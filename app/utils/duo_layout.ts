// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {type DuoDivisionRegion, type DuoLayoutState, type DuoSizeClass, type DuoVerticalBarEdge} from '@mattermost/rnutils';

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

    if (hasDivisionCapability && horizontalSizeClass === 'regular' && landscape) {
        return DuoLayoutMode.SideBySide;
    }

    return DuoLayoutMode.SingleColumn;
}

/**
 * iPhone Duo dock placement. The system trait decides the edge.
 * Leading or trailing means the side dock. Unspecified means the bottom bar.
 */
const DUO_DISPLAY_ASPECT = 1.7;

export function resolveTabBarPose(state: DuoLayoutState): TabBarPose {
    if (state.verticalBarEdge === 'leading' || state.verticalBarEdge === 'trailing') {
        return TabBarPose.Side;
    }
    if (state.verticalBarEdge === 'unspecified') {
        return TabBarPose.Bottom;
    }

    const {width, height, division, hasDivisionCapability} = state;
    if (width <= 0 || height <= 0) {
        return TabBarPose.Bottom;
    }

    const landscape = width > height;
    const activeDivision = Boolean(division?.isActive && division.width > 0 && division.height > 0);
    const aspect = Math.max(width, height) / Math.min(width, height);
    const duoShapedDisplay = aspect < DUO_DISPLAY_ASPECT;

    if (activeDivision) {
        return landscape ? TabBarPose.Side : TabBarPose.Bottom;
    }

    if (hasDivisionCapability || duoShapedDisplay) {
        return TabBarPose.Side;
    }

    return TabBarPose.Bottom;
}

export function getActiveDivisionBoundaryY(state: DuoLayoutState): number | undefined {
    const division = state.division;
    if (!division?.isActive || division.height <= 0) {
        return undefined;
    }
    return division.y + (division.height / 2);
}
