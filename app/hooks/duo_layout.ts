// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {useWindowDimensions} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {BOTTOM_TAB_HEIGHT} from '@constants/view';
import {useDuoLayoutContext} from '@context/duo_layout';
import {useIsTablet} from '@hooks/device';
import {DuoLayoutMode, getActiveDivisionBoundaryY, isDuoInnerPortraitLayout, isDuoOuterCompactWindow, resolveDuoComposerBottomTabBarInset, resolveTabBarPose, type TabBarPose} from '@utils/duo_layout';

export function useDuoLayoutState() {
    return useDuoLayoutContext().state;
}

export function useDuoLayoutMode() {
    return useDuoLayoutContext().mode;
}

export function useTabBarPose(): TabBarPose {
    const state = useDuoLayoutState();
    return resolveTabBarPose(state);
}

/** Channel list + detail pane (iPad or iPhone Duo side-by-side). */
export function useMasterDetailLayout() {
    const isTablet = useIsTablet();
    const mode = useDuoLayoutMode();
    const {width, height} = useWindowDimensions();
    if (isTablet) {
        return true;
    }

    // A stale inner payload can still say side-by-side after the outer display
    // is active. The cover window stays a single column.
    if (isDuoOuterCompactWindow(width, height)) {
        return false;
    }
    return mode === DuoLayoutMode.SideBySide;
}

export function useDuoPortraitFoldStack() {
    const mode = useDuoLayoutMode();
    const {width, height} = useWindowDimensions();
    if (isDuoOuterCompactWindow(width, height)) {
        return false;
    }
    return mode === DuoLayoutMode.PortraitFoldStack;
}

export function useDuoInnerPortraitLayout() {
    const state = useDuoLayoutState();
    return isDuoInnerPortraitLayout(state);
}

export function useDuoFoldBoundaryY() {
    const state = useDuoLayoutState();
    return getActiveDivisionBoundaryY(state);
}

export function useDuoComposerBottomTabBarInset(): number {
    const state = useDuoLayoutState();
    const {bottom} = useSafeAreaInsets();
    return resolveDuoComposerBottomTabBarInset(state, bottom);
}

/** Tab bar height for the post-draft keyboard state machine (iPad split view or Duo bottom dock). */
export function useComposerKeyboardTabBarHeight(): number {
    const isTablet = useIsTablet();
    const duoBottomTabBarInset = useDuoComposerBottomTabBarInset();
    if (isTablet) {
        return BOTTOM_TAB_HEIGHT;
    }
    return duoBottomTabBarInset;
}
