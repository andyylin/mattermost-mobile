// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {useDuoLayoutContext} from '@context/duo_layout';
import {useIsTablet} from '@hooks/device';
import {DuoLayoutMode, getActiveDivisionBoundaryY, isDuoInnerPortraitLayout, resolveTabBarPose, type TabBarPose} from '@utils/duo_layout';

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
    return isTablet || mode === DuoLayoutMode.SideBySide;
}

export function useDuoPortraitFoldStack() {
    const mode = useDuoLayoutMode();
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
