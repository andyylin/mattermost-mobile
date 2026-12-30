// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {act, renderHook} from '@testing-library/react-native';
import {withTiming} from 'react-native-reanimated';

import {useShowMoreAnimatedStyle} from './show_more';

jest.mock('react-native-reanimated', () => ({
    useAnimatedStyle: (callback: () => any) => callback(),
    withTiming: jest.fn((value) => value),
}));

describe('useShowMoreAnimatedStyle', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('returns maxHeight when height is undefined', () => {
        const maxHeight = 100;
        const {result} = renderHook(() =>
            useShowMoreAnimatedStyle(undefined, maxHeight, false),
        );

        expect(result.current).toEqual({
            maxHeight,
        });
    });

    it('animates to maxHeight when not open', () => {
        const height = 200;
        const maxHeight = 100;
        const {result} = renderHook(() =>
            useShowMoreAnimatedStyle(height, maxHeight, false),
        );

        expect(result.current).toEqual({
            maxHeight,
        });
        expect(withTiming).toHaveBeenCalledWith(maxHeight, {duration: 300});
    });

    it('does not restart the expand animation when maxHeight jitters but stays open', () => {
        const height = 1200;
        const {result, rerender} = renderHook(
            ({maxHeight, open}) => useShowMoreAnimatedStyle(height, maxHeight, open),
            {initialProps: {maxHeight: 530, open: true}},
        );

        expect(withTiming).not.toHaveBeenCalled();

        act(() => {
            for (let index = 0; index < 40; index += 1) {
                rerender({
                    maxHeight: Math.round(((951 + ((index % 9) * 0.05)) * 0.5) + 54),
                    open: true,
                });
            }
        });

        expect(result.current).toEqual({maxHeight: height});
        expect(withTiming).not.toHaveBeenCalled();
    });

    it('keeps the expanded height without re-animating when open', () => {
        const height = 200;
        const maxHeight = 100;
        const {result} = renderHook(() =>
            useShowMoreAnimatedStyle(height, maxHeight, true),
        );

        expect(result.current).toEqual({
            maxHeight: height,
        });
        expect(withTiming).not.toHaveBeenCalled();
    });
});
