// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {useDuoLayoutState} from '@hooks/duo_layout';
import {useOmitsSplitDetailTopInset} from '@hooks/header';
import {
    type DuoHorizontalSide,
    resolveDuoCornerControlInsetTop,
    resolveDuoHeaderTrailingInset,
    resolveDuoHomeChannelListHeaderContentTop,
    resolveDuoMessageColumnHorizontalInsets,
    resolveDuoNavigationHeaderCornerControlTop,
    type DuoMessageColumnHorizontalInsets,
} from '@utils/duo_layout';

export function useDuoCornerControlInsetTop(side: DuoHorizontalSide, contentTop = 0): number {
    const state = useDuoLayoutState();
    return resolveDuoCornerControlInsetTop(state, side, contentTop);
}

/** Top offset for navigation header corner controls in the Duo split detail column. */
export function useDuoNavigationHeaderCornerControlTop(side: DuoHorizontalSide): number {
    const omitTopInset = useOmitsSplitDetailTopInset();
    const state = useDuoLayoutState();
    if (!omitTopInset) {
        return 0;
    }
    return resolveDuoNavigationHeaderCornerControlTop(state, side);
}

/** Trailing inset so outer-portrait header controls clear the clock, status icons, and camera. */
export function useDuoHeaderTrailingInset(): number {
    const state = useDuoLayoutState();
    return resolveDuoHeaderTrailingInset(state);
}

export function useDuoHomeChannelListCornerInsetTop(side: DuoHorizontalSide): number {
    const state = useDuoLayoutState();
    const insets = useSafeAreaInsets();
    const contentTop = resolveDuoHomeChannelListHeaderContentTop(insets.top, state);
    return resolveDuoCornerControlInsetTop(state, side, contentTop);
}

/** Leading/trailing padding for split detail message columns in landscape side-dock. */
export function useDuoMessageColumnHorizontalInsets(): DuoMessageColumnHorizontalInsets {
    const state = useDuoLayoutState();
    return resolveDuoMessageColumnHorizontalInsets(state);
}
