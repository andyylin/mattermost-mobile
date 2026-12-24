// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {useWindowDimensions} from 'react-native';

import {useDuoLayoutContext} from '@context/duo_layout';
import {useIsTablet} from '@hooks/device';
import {DuoLayoutMode, getActiveDivisionBoundaryY, isDuoInnerPortraitLayout, isDuoOuterCompactWindow, resolveTabBarPose, type TabBarPose} from '@utils/duo_layout';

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
