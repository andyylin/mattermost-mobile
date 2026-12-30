// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {act, renderHook} from '@testing-library/react-native';
import {type LayoutChangeEvent} from 'react-native';

import {
    clearPostMessageShowMoreStateForTests,
    isPostMessageExpandedForTests,
    resolveMeasuredMessageHeight,
    usePostMessageShowMore,
} from './post_message_show_more';

function layoutEvent(height: number): LayoutChangeEvent {
    return {
        nativeEvent: {layout: {height, width: 0, x: 0, y: 0}},
    } as LayoutChangeEvent;
}

describe('resolveMeasuredMessageHeight', () => {
    it('should ignore clamped measurements while expanded', () => {
        expect(resolveMeasuredMessageHeight(120, 200, true, 400)).toBe(400);
    });

    it('should capture overflowing height when collapsed', () => {
        expect(resolveMeasuredMessageHeight(400, 200, false, undefined)).toBe(400);
    });
});

describe('show-more', () => {
    const postId = 'post-show-more-test';

    beforeEach(() => {
        clearPostMessageShowMoreStateForTests();
    });

    it('should keep maxHeight stable while expanded when window height noise rounds to the same value', () => {
        const windowHeights = Array.from({length: 40}, (_, index) => 951 + ((index % 10) * 0.05));
        const {result, rerender} = renderHook(
            ({windowHeight}) => {
                const maxHeight = Math.round((windowHeight * 0.5) + 54);
                return usePostMessageShowMore(postId, maxHeight);
            },
            {initialProps: {windowHeight: 951}},
        );

        act(() => {
            result.current.onLayout(layoutEvent(1200));
            result.current.toggleOpen();
        });

        act(() => {
            for (const windowHeight of windowHeights) {
                rerender({windowHeight});
            }
        });

        expect(result.current.open).toBe(true);
        expect(result.current.height).toBe(1200);
        expect(isPostMessageExpandedForTests(postId)).toBe(true);
    });

    it('should stay expanded when maxHeight changes like a Duo layout update', () => {
        const {result, rerender} = renderHook(
            ({maxHeight}) => usePostMessageShowMore(postId, maxHeight),
            {initialProps: {maxHeight: 300}},
        );

        act(() => {
            result.current.onLayout(layoutEvent(500));
            result.current.toggleOpen();
        });

        expect(result.current.open).toBe(true);
        expect(isPostMessageExpandedForTests(postId)).toBe(true);

        rerender({maxHeight: 280});

        expect(result.current.open).toBe(true);
        expect(result.current.height).toBe(500);
    });

    it('should restore expanded state when the hook is recycled onto another post id', () => {
        const expandedPostId = 'post-expanded';
        const otherPostId = 'post-collapsed';

        const {result: expanded} = renderHook(() => usePostMessageShowMore(expandedPostId, 300));
        act(() => {
            expanded.current.onLayout(layoutEvent(500));
            expanded.current.toggleOpen();
        });

        const {result, rerender} = renderHook(
            ({id}) => usePostMessageShowMore(id, 300),
            {initialProps: {id: otherPostId}},
        );

        expect(result.current.open).toBe(false);

        rerender({id: expandedPostId});

        expect(result.current.open).toBe(true);
        expect(result.current.height).toBe(500);
    });

    it('should restore expanded state after remount', () => {
        const {result, unmount} = renderHook(() => usePostMessageShowMore(postId, 300));

        act(() => {
            result.current.onLayout(layoutEvent(500));
            result.current.toggleOpen();
        });

        unmount();

        const {result: remounted} = renderHook(() => usePostMessageShowMore(postId, 320));

        expect(remounted.current.open).toBe(true);
        expect(remounted.current.height).toBe(500);
    });

    it('should not replace full height with a clamped onLayout during expand', () => {
        const {result} = renderHook(() => usePostMessageShowMore(postId, 300));

        act(() => {
            result.current.onLayout(layoutEvent(500));
        });

        act(() => {
            result.current.toggleOpen();
            result.current.onLayout(layoutEvent(250));
        });

        expect(result.current.height).toBe(500);
    });
});
