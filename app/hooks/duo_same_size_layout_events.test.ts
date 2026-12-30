// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {type DuoLayoutState} from '@mattermost/rnutils';
import {act, renderHook} from '@testing-library/react-native';
import React from 'react';
import {type LayoutChangeEvent, type NativeEventEmitter} from 'react-native';
import {withTiming} from 'react-native-reanimated';

import DuoLayoutProvider, {useDuoLayoutContext} from '@context/duo_layout';
import {testSetUtilsEmitter, useWindowDimensions} from '@hooks/device';
import {
    clearPostMessageShowMoreStateForTests,
    isPostMessageExpandedForTests,
    usePostMessageShowMore,
} from '@hooks/post_message_show_more';
import {useShowMoreAnimatedStyle} from '@hooks/show_more';
import {testSetRnUtilsEmitter} from '@utils/rnutils_emitter';

jest.mock('react-native/Libraries/Utilities/Platform', () => ({
    OS: 'ios',
    select: jest.fn((obj) => obj.ios),
}));

jest.mock('react-native', () => {
    const actual = jest.requireActual('react-native');
    return {
        ...actual,
        Dimensions: {
            addEventListener: jest.fn(() => ({remove: jest.fn()})),
        },
    };
});

jest.mock('react-native-reanimated', () => ({
    useAnimatedStyle: (callback: () => unknown) => callback(),
    withTiming: jest.fn((value: number) => value),
}));

const SHOW_MORE_HEIGHT = 54;

jest.mock('@mattermost/rnutils', () => {
    const fixture = {
        width: 669,
        height: 951,
        horizontalSizeClass: 'regular',
        verticalSizeClass: 'regular',
        hasDivisionCapability: true,
        division: null,
        safeAreaInsets: {top: 59, left: 0, bottom: 34, right: 0},
        occlusionRegions: [],
        verticalBarEdge: 'unspecified',
    };
    return {
        __esModule: true,
        default: {
            getDuoLayoutState: jest.fn(() => fixture),
            getWindowDimensions: jest.fn(() => ({width: 669, height: 951})),
            isRunningInSplitView: jest.fn(() => ({isSplit: false, isTablet: false})),
        },
        getWindowDimensions: jest.fn(() => ({width: 669, height: 951})),
        getDuoLayoutState: jest.fn(() => fixture),
        isRunningInSplitView: jest.fn(() => ({isSplit: false, isTablet: false})),
    };
});

type EmitterListeners = {
    DimensionsChanged?: (payload: {width: number; height: number}) => void;
    DuoLayoutChanged?: (payload: DuoLayoutState) => void;
};

function createMockRnUtilsEmitter() {
    const listeners: EmitterListeners = {};
    const duoLayoutHandlerCalls: DuoLayoutState[] = [];

    const emitter = {
        addListener: jest.fn((eventName: string, handler: (payload: unknown) => void) => {
            if (eventName === 'DimensionsChanged') {
                listeners.DimensionsChanged = handler as EmitterListeners['DimensionsChanged'];
            }
            if (eventName === 'DuoLayoutChanged') {
                listeners.DuoLayoutChanged = (payload: DuoLayoutState) => {
                    duoLayoutHandlerCalls.push(payload);
                    handler(payload);
                };
            }
            return {remove: jest.fn()};
        }),
    } as unknown as NativeEventEmitter;

    return {
        emitter,
        emitDimensionsChanged(payload: {width: number; height: number}) {
            const handler = listeners.DimensionsChanged;
            handler?.(payload);
        },
        emitDuoLayoutChanged(payload: DuoLayoutState) {
            const handler = listeners.DuoLayoutChanged;
            handler?.(payload);
        },
        duoLayoutHandlerCalls,
    };
}

function layoutEvent(height: number): LayoutChangeEvent {
    return {
        nativeEvent: {layout: {height, width: 0, x: 0, y: 0}},
    } as LayoutChangeEvent;
}

function maxHeightForWindowHeight(height: number): number {
    return Math.round((height * 0.5) + SHOW_MORE_HEIGHT);
}

/** Mirrors `Message` show-more wiring while a layout event stream is active. */
function useOpenMessageUnderWindowDimensions(postId: string) {
    const dimensions = useWindowDimensions();
    const maxHeight = maxHeightForWindowHeight(dimensions.height);
    const {height, onLayout, open, toggleOpen} = usePostMessageShowMore(postId, maxHeight);
    const animatedStyle = useShowMoreAnimatedStyle(height, maxHeight, open);
    return {
        dimensions,
        maxHeight,
        height,
        onLayout,
        open,
        toggleOpen,
        animatedStyle,
    };
}

function emitRepeatedSameRoundedDimensions(
    emit: (payload: {width: number; height: number}) => void,
    count: number,
) {
    for (let index = 0; index < count; index += 1) {
        emit({
            width: 669 + ((index % 9) * 0.05),
            height: 951 + (((index + 3) % 11) * 0.04),
        });
    }
}

describe('same-size layout noise while show-more is open', () => {
    const postId = 'post-bot-long-message';

    beforeEach(() => {
        jest.clearAllMocks();
        clearPostMessageShowMoreStateForTests();
    });

    it('should ignore many DimensionsChanged events with the same rounded size', () => {
        const {emitter, emitDimensionsChanged} = createMockRnUtilsEmitter();
        testSetRnUtilsEmitter(emitter);
        testSetUtilsEmitter(emitter);

        let renderCount = 0;
        const {result} = renderHook(() => {
            renderCount += 1;
            return useWindowDimensions();
        });

        expect(result.current).toEqual({width: 669, height: 951});
        const dimensionsAfterMount = result.current;

        act(() => {
            emitRepeatedSameRoundedDimensions(emitDimensionsChanged, 40);
        });

        expect(result.current).toBe(dimensionsAfterMount);
        expect(result.current).toEqual({width: 669, height: 951});
        expect(renderCount).toBe(1);
    });

    it('should not apply DuoLayoutChanged while only same-rounded DimensionsChanged repeat', () => {
        const {emitter, emitDimensionsChanged, duoLayoutHandlerCalls} = createMockRnUtilsEmitter();
        testSetRnUtilsEmitter(emitter);
        testSetUtilsEmitter(emitter);

        let consumerRenders = 0;
        const {result} = renderHook(() => {
            consumerRenders += 1;
            return useDuoLayoutContext();
        }, {
            wrapper: ({children}) => React.createElement(DuoLayoutProvider, null, children),
        });

        const poseAfterMount = result.current.state;

        act(() => {
            emitRepeatedSameRoundedDimensions(emitDimensionsChanged, 40);
        });

        expect(duoLayoutHandlerCalls).toHaveLength(0);
        expect(result.current.state).toBe(poseAfterMount);
        expect(consumerRenders).toBe(1);
    });

    it('should keep an expanded long message open without restarting the expand animation', () => {
        const {emitter, emitDimensionsChanged, duoLayoutHandlerCalls} = createMockRnUtilsEmitter();
        testSetRnUtilsEmitter(emitter);
        testSetUtilsEmitter(emitter);

        const {result} = renderHook(() => useOpenMessageUnderWindowDimensions(postId));

        act(() => {
            result.current.onLayout(layoutEvent(1200));
            result.current.toggleOpen();
        });

        expect(result.current.open).toBe(true);
        expect(isPostMessageExpandedForTests(postId)).toBe(true);
        expect(result.current.animatedStyle).toEqual({maxHeight: 1200});

        jest.clearAllMocks();

        act(() => {
            emitRepeatedSameRoundedDimensions(emitDimensionsChanged, 50);
        });

        expect(duoLayoutHandlerCalls).toHaveLength(0);
        expect(result.current.open).toBe(true);
        expect(result.current.height).toBe(1200);
        expect(result.current.animatedStyle).toEqual({maxHeight: 1200});
        expect(withTiming).not.toHaveBeenCalled();

        act(() => {
            result.current.toggleOpen();
        });

        expect(result.current.open).toBe(false);
        expect(isPostMessageExpandedForTests(postId)).toBe(false);
    });

    it('should re-read stored open state when the list row is recycled onto another post id', () => {
        clearPostMessageShowMoreStateForTests();
        const expandedPostId = 'expanded-bot-post';
        const collapsedPostId = 'collapsed-post';

        const {emitter, emitDimensionsChanged} = createMockRnUtilsEmitter();
        testSetRnUtilsEmitter(emitter);
        testSetUtilsEmitter(emitter);

        const {result: seed} = renderHook(() => usePostMessageShowMore(expandedPostId, 530));
        act(() => {
            seed.current.onLayout(layoutEvent(1200));
            seed.current.toggleOpen();
        });

        const {result, rerender} = renderHook(
            ({id}) => useOpenMessageUnderWindowDimensions(id),
            {initialProps: {id: collapsedPostId}},
        );

        expect(result.current.open).toBe(false);

        rerender({id: expandedPostId});

        expect(result.current.open).toBe(true);
        expect(result.current.height).toBe(1200);
        expect(isPostMessageExpandedForTests(expandedPostId)).toBe(true);

        act(() => {
            emitRepeatedSameRoundedDimensions(emitDimensionsChanged, 25);
        });

        expect(result.current.open).toBe(true);
        expect(result.current.animatedStyle).toEqual({maxHeight: 1200});
    });
});
