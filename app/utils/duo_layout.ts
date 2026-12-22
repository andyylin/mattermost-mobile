// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {type DuoDivisionRegion, type DuoLayoutState, type DuoSizeClass, type DuoVerticalBarEdge} from '@mattermost/rnutils';

import {DUO_INNER_PORTRAIT_SIDEBAR_WIDTH, DUO_INNER_PORTRAIT_STATUS_CLEARANCE, TABLET_SIDEBAR_WIDTH, TEAM_SIDEBAR_WIDTH} from '@constants/view';

export const DuoLayoutMode = {
    SingleColumn: 'singleColumn',
    SideBySide: 'sideBySide',
    PortraitFoldStack: 'portraitFoldStack',
} as const;

// eslint-disable-next-line @typescript-eslint/no-redeclare -- TypeScript supports same-name type/value pairs as enum alternative
export type DuoLayoutMode = typeof DuoLayoutMode[keyof typeof DuoLayoutMode];

export const TabBarPose = {
    Side: 'side',
    Bottom: 'bottom',
} as const;

// eslint-disable-next-line @typescript-eslint/no-redeclare -- TypeScript supports same-name type/value pairs as enum alternative
export type TabBarPose = typeof TabBarPose[keyof typeof TabBarPose];

const DEFAULT_STATE: DuoLayoutState = {
    width: 0,
    height: 0,
    horizontalSizeClass: 'unspecified',
    verticalSizeClass: 'unspecified',
    hasDivisionCapability: false,
    division: null,
};

export function normalizeDuoLayoutState(state?: DuoLayoutState | null): DuoLayoutState {
    if (!state) {
        return DEFAULT_STATE;
    }
    return {
        width: state.width ?? 0,
        height: state.height ?? 0,
        horizontalSizeClass: (state.horizontalSizeClass ?? 'unspecified') as DuoSizeClass,
        verticalSizeClass: (state.verticalSizeClass ?? 'unspecified') as DuoSizeClass,
        hasDivisionCapability: Boolean(state.hasDivisionCapability),
        division: normalizeDivision(state.division),
        verticalBarEdge: normalizeVerticalBarEdge(state.verticalBarEdge),
    };
}

function normalizeVerticalBarEdge(edge?: DuoVerticalBarEdge): DuoVerticalBarEdge | undefined {
    if (edge === 'leading' || edge === 'trailing' || edge === 'unspecified') {
        return edge;
    }
    return undefined;
}

function normalizeDivision(division?: DuoDivisionRegion | null): DuoDivisionRegion | null {
    if (!division) {
        return null;
    }
    return {
        x: division.x ?? 0,
        y: division.y ?? 0,
        width: division.width ?? 0,
        height: division.height ?? 0,
        isActive: Boolean(division.isActive),
    };
}

export function resolveDuoLayoutMode(state: DuoLayoutState): DuoLayoutMode {
    const {width, height, horizontalSizeClass, hasDivisionCapability, division} = state;
    if (width <= 0 || height <= 0) {
        return DuoLayoutMode.SingleColumn;
    }

    const landscape = width > height;
    const activeDivision = division?.isActive && division.width > 0 && division.height > 0;

    if (activeDivision && division) {
        if (landscape) {
            return DuoLayoutMode.SideBySide;
        }
        if (division.width >= division.height) {
            return DuoLayoutMode.PortraitFoldStack;
        }
        return DuoLayoutMode.SideBySide;
    }

    if (hasDivisionCapability && horizontalSizeClass === 'regular') {
        return DuoLayoutMode.SideBySide;
    }

    return DuoLayoutMode.SingleColumn;
}

/**
 * iPhone Duo tab bar placement follows the system `verticalBarEdge` trait.
 * Do not guess from size or division; UIKit places the Liquid Glass dock.
 */
export function resolveTabBarPose(state: DuoLayoutState): TabBarPose {
    if (state.verticalBarEdge === 'leading' || state.verticalBarEdge === 'trailing') {
        return TabBarPose.Side;
    }
    return TabBarPose.Bottom;
}

/** iPhone Duo poses that use UITabBarController (side or bottom Liquid Glass). */
export function isDuoInnerPortraitLayout(state: DuoLayoutState): boolean {
    const {width, height} = state;
    if (width <= 0 || height <= 0 || width >= height) {
        return false;
    }
    const mode = resolveDuoLayoutMode(state);
    return mode === DuoLayoutMode.SideBySide || mode === DuoLayoutMode.PortraitFoldStack;
}

export function resolveTabletSidebarBaseWidth(isTablet: boolean, state: DuoLayoutState): number {
    if (isTablet) {
        return TABLET_SIDEBAR_WIDTH;
    }
    if (isDuoInnerPortraitLayout(state)) {
        return DUO_INNER_PORTRAIT_SIDEBAR_WIDTH;
    }
    return TABLET_SIDEBAR_WIDTH;
}

export function resolveHomeSplitTopSpacerHeight(safeAreaTop: number, state: DuoLayoutState): number {
    if (isDuoInnerPortraitLayout(state)) {
        return DUO_INNER_PORTRAIT_STATUS_CLEARANCE;
    }
    return safeAreaTop;
}

export function resolveChannelListTabletWidth(isTablet: boolean, moreThanOneTeam: boolean, state: DuoLayoutState): number {
    if (!isTablet && isDuoInnerPortraitLayout(state)) {
        return DUO_INNER_PORTRAIT_SIDEBAR_WIDTH;
    }
    const base = resolveTabletSidebarBaseWidth(isTablet, state);
    return base - (moreThanOneTeam ? TEAM_SIDEBAR_WIDTH : 0);
}

export function usesDuoSystemTabBar(state: DuoLayoutState): boolean {
    if (resolveTabBarPose(state) === TabBarPose.Side) {
        return true;
    }
    const mode = resolveDuoLayoutMode(state);
    return mode === DuoLayoutMode.PortraitFoldStack || mode === DuoLayoutMode.SideBySide;
}

export function getActiveDivisionBoundaryY(state: DuoLayoutState): number | undefined {
    const division = state.division;
    if (!division?.isActive || division.height <= 0) {
        return undefined;
    }
    return division.y + (division.height / 2);
}
