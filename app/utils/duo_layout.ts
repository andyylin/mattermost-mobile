// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {type DuoDivisionRegion, type DuoLayoutState, type DuoOcclusionRegion, type DuoSafeAreaInsets, type DuoSizeClass, type DuoVerticalBarEdge} from '@mattermost/rnutils';

import {BOTTOM_TAB_HEIGHT, DUO_INNER_PORTRAIT_SIDEBAR_WIDTH, DUO_INNER_PORTRAIT_STATUS_CLEARANCE, TABLET_SIDEBAR_WIDTH, TEAM_SIDEBAR_WIDTH} from '@constants/view';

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

export type DuoHorizontalSide = 'leading' | 'trailing';

/** Categories list sidebar padding below the home split status spacer. */
export const DUO_HOME_CHANNEL_LIST_PADDING_TOP = 10;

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
        safeAreaInsets: normalizeSafeAreaInsets(state.safeAreaInsets),
        occlusionRegions: normalizeOcclusionRegions(state.occlusionRegions),
        verticalBarEdge: normalizeVerticalBarEdge(state.verticalBarEdge),
    };
}

function normalizeSafeAreaInsets(insets?: DuoSafeAreaInsets | null): DuoSafeAreaInsets | null {
    if (!insets) {
        return null;
    }
    return {
        top: insets.top ?? 0,
        left: insets.left ?? 0,
        bottom: insets.bottom ?? 0,
        right: insets.right ?? 0,
    };
}

function normalizeOcclusionRegions(regions?: readonly DuoOcclusionRegion[] | null): DuoOcclusionRegion[] {
    if (!regions?.length) {
        return [];
    }
    return regions.map((region) => ({
        x: region.x ?? 0,
        y: region.y ?? 0,
        width: region.width ?? 0,
        height: region.height ?? 0,
        isActive: Boolean(region.isActive),
    }));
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

/** Clock/camera corner insets apply only when the status strip overlaps the app (bottom dock). */
export function usesDuoInnerPortraitCornerInsets(state: DuoLayoutState): boolean {
    return isDuoInnerPortraitLayout(state) && resolveTabBarPose(state) === TabBarPose.Bottom;
}

/** Outer cover display in portrait. Inner portrait is wider than this. */
export function isDuoOuterCompactWindow(width: number, height: number): boolean {
    return width > 0 && height > width && width < 600;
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

export function resolveDuoHomeChannelListHeaderContentTop(safeAreaTop: number, state: DuoLayoutState): number {
    return resolveHomeSplitTopSpacerHeight(safeAreaTop, state) + DUO_HOME_CHANNEL_LIST_PADDING_TOP;
}

/**
 * Extra top inset for home sidebar header corner controls (+).
 * Inner portrait keeps titles on the clock row; occlusion clearance is not applied as header band padding.
 */
export function resolveDuoHomeChannelListCornerControlInsetTop(
    state: DuoLayoutState,
    side: DuoHorizontalSide,
    safeAreaTop: number,
): number {
    if (usesDuoInnerPortraitCornerInsets(state)) {
        return 0;
    }
    const contentTop = resolveDuoHomeChannelListHeaderContentTop(safeAreaTop, state);
    return resolveDuoCornerControlInsetTop(state, side, contentTop);
}

/**
 * Lower edge of the system-obstructed band at a screen corner (status bar, camera occlusions).
 * Uses native safe-area and UIView occlusion regions when present.
 */
export function resolveObstructedDepthFromTop(state: DuoLayoutState, side: DuoHorizontalSide): number {
    const width = state.width;
    const safeTop = state.safeAreaInsets?.top ?? 0;
    if (width <= 0) {
        return safeTop;
    }

    const midpoint = width / 2;
    let depth = safeTop;
    for (const region of state.occlusionRegions ?? []) {
        if (!region.isActive) {
            continue;
        }
        const centerX = region.x + (region.width / 2);
        const onSide = side === 'trailing' ? centerX >= midpoint : centerX < midpoint;
        if (!onSide) {
            continue;
        }
        const bottom = region.y + region.height;
        if (bottom > depth) {
            depth = bottom;
        }
    }

    return depth;
}

/** Typical height of circular header icon buttons and the thread follow pill. */
export const DUO_CORNER_HEADER_CONTROL_HEIGHT = 28;

/** Gap below the obstructed region before a corner control's top edge. */
export const DUO_CORNER_CONTROL_CLEARANCE_GAP = 4;

/**
 * Extra downward shift for a corner control.
 * Pass `contentTop` when the control's top edge is anchored from the layout top.
 * Pass `contentBottom` when the control is bottom-aligned in a fixed-height header row.
 */
export function resolveDuoCornerControlInsetTop(
    state: DuoLayoutState,
    side: DuoHorizontalSide,
    contentTop: number,
    contentBottom?: number,
): number {
    if (!usesDuoInnerPortraitCornerInsets(state)) {
        return 0;
    }

    const obstructionBottom = resolveObstructedDepthFromTop(state, side);
    if (contentBottom !== undefined) {
        return Math.max(0, obstructionBottom - contentBottom);
    }
    const layoutTop = Math.max(contentTop, DUO_INNER_PORTRAIT_STATUS_CLEARANCE);
    return Math.max(0, obstructionBottom - layoutTop);
}

/** Top edge for a corner control in a short navigation header (titles stay on the clock row). */
export function resolveDuoNavigationHeaderCornerControlTop(
    state: DuoLayoutState,
    side: DuoHorizontalSide,
): number {
    if (!usesDuoInnerPortraitCornerInsets(state)) {
        return 0;
    }

    const obstructionBottom = resolveObstructedDepthFromTop(state, side);
    if (obstructionBottom <= 0) {
        return 0;
    }

    return obstructionBottom + DUO_CORNER_CONTROL_CLEARANCE_GAP;
}

/** True when the navigation header corner control sits below the short title band. */
export function duoNavigationHeaderCornerControlClearsObstruction(
    state: DuoLayoutState,
    side: DuoHorizontalSide,
): boolean {
    const controlTop = resolveDuoNavigationHeaderCornerControlTop(state, side);
    if (controlTop <= 0) {
        return true;
    }
    return controlTop >= resolveObstructedDepthFromTop(state, side);
}

/**
 * Trailing inset for header controls on the outer portrait screen.
 * The side dock leaves the clock, status icons, and front camera on the trailing edge,
 * and a top-trailing control otherwise sits under that band.
 * Landscape and the inner portrait keep their existing header insets.
 */
export type DuoMessageColumnHorizontalInsets = Readonly<{
    leading: number;
    trailing: number;
}>;

const EMPTY_MESSAGE_COLUMN_INSETS: DuoMessageColumnHorizontalInsets = {leading: 0, trailing: 0};

/** Width of the Liquid Glass side tab capsule overlapping the message column in landscape. */
export const DUO_LANDSCAPE_SIDE_TAB_PILL_RESERVE = 72;

function resolveDuoLandscapeSideOcclusionInset(state: DuoLayoutState, side: DuoHorizontalSide): number {
    const width = state.width;
    if (width <= 0) {
        return 0;
    }

    let inset = side === 'trailing' ? (state.safeAreaInsets?.right ?? 0) : (state.safeAreaInsets?.left ?? 0);
    const midpoint = width / 2;
    for (const region of state.occlusionRegions ?? []) {
        if (!region.isActive) {
            continue;
        }
        const regionMaxX = region.x + region.width;
        const touchesTrailingEdge = regionMaxX >= width - 1;
        const touchesLeadingEdge = region.x <= 1;
        const centerX = region.x + (region.width / 2);
        const onSide = side === 'trailing'
            ? (centerX >= midpoint || touchesTrailingEdge)
            : (centerX < midpoint || touchesLeadingEdge);
        if (!onSide) {
            continue;
        }
        if (side === 'trailing') {
            inset = Math.max(inset, width - region.x);
        } else {
            inset = Math.max(inset, regionMaxX);
        }
    }

    const barEdge = state.verticalBarEdge ?? 'unspecified';
    if (side === 'trailing' && (barEdge === 'trailing' || barEdge === 'unspecified')) {
        inset = Math.max(inset, DUO_LANDSCAPE_SIDE_TAB_PILL_RESERVE);
    } else if (side === 'leading' && barEdge === 'leading') {
        inset = Math.max(inset, DUO_LANDSCAPE_SIDE_TAB_PILL_RESERVE);
    }

    return Math.max(0, inset);
}

function usesDuoLandscapeSideTabMessageInsets(state: DuoLayoutState): boolean {
    if (state.width <= 0 || state.width <= state.height) {
        return false;
    }
    if (resolveTabBarPose(state) === TabBarPose.Side) {
        return true;
    }

    // UIKit can place the dock on the edge while verticalBarEdge is still unspecified.
    return state.horizontalSizeClass === 'regular' && usesDuoSystemTabBar(state);
}

/**
 * Horizontal inset for the split detail message column in landscape when the system
 * tab pill sits on an edge. Keeps post text inside the unobstructed band.
 */
export function resolveDuoMessageColumnHorizontalInsets(state: DuoLayoutState): DuoMessageColumnHorizontalInsets {
    if (!usesDuoLandscapeSideTabMessageInsets(state)) {
        return EMPTY_MESSAGE_COLUMN_INSETS;
    }

    return {
        leading: resolveDuoLandscapeSideOcclusionInset(state, 'leading'),
        trailing: resolveDuoLandscapeSideOcclusionInset(state, 'trailing'),
    };
}

export function usesDuoMessageColumnHorizontalInsets(state: DuoLayoutState): boolean {
    const insets = resolveDuoMessageColumnHorizontalInsets(state);
    return insets.leading > 0 || insets.trailing > 0;
}

export function resolveDuoHeaderTrailingInset(state: DuoLayoutState): number {
    if (resolveTabBarPose(state) !== TabBarPose.Side) {
        return 0;
    }
    if (state.width <= 0 || state.width >= state.height) {
        return 0;
    }

    let inset = state.safeAreaInsets?.right ?? 0;
    const midpoint = state.width / 2;
    for (const region of state.occlusionRegions ?? []) {
        if (!region.isActive) {
            continue;
        }
        const centerX = region.x + (region.width / 2);
        if (centerX < midpoint) {
            continue;
        }
        inset = Math.max(inset, state.width - region.x);
    }
    return Math.max(0, inset);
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

/** Inner-portrait bottom-dock top edge on iPhone Duo (669×951 pose); used in layout regression tests. */
export const DUO_INNER_PORTRAIT_BOTTOM_DOCK_TOP_Y = 868;

/** Allowed gap between the composer bottom and the top of the bottom glass dock (pt). */
export const DUO_COMPOSER_DOCK_MAX_GAP_PT = 0;

/**
 * Bottom clearance for the message composer when UIKit shows the Liquid Glass tab bar
 * along the bottom edge (inner portrait). Includes home-indicator safe area below the bar.
 */
export function resolveDuoComposerBottomTabBarInset(state: DuoLayoutState, runtimeSafeAreaBottom = 0): number {
    if (resolveTabBarPose(state) !== TabBarPose.Bottom) {
        return 0;
    }
    if (!isDuoInnerPortraitLayout(state)) {
        return 0;
    }
    const safeBottom = Math.max(state.safeAreaInsets?.bottom ?? 0, runtimeSafeAreaBottom);
    if (safeBottom >= BOTTOM_TAB_HEIGHT) {
        return safeBottom;
    }
    return BOTTOM_TAB_HEIGHT + safeBottom;
}

export function measureDuoComposerDockGap(composerBottomY: number, dockTopY: number): number {
    return Math.max(0, dockTopY - composerBottomY);
}

/** Inverted post list `marginTop`: composer height plus bottom-dock clearance so thread text stops above the composer. */
export function resolveDuoInvertedPostListMarginTop(postInputContainerHeight: number, composerBottomTabBarInset: number): number {
    if (composerBottomTabBarInset <= 0) {
        return postInputContainerHeight;
    }
    return postInputContainerHeight + composerBottomTabBarInset;
}

/**
 * True when list margin omits the dock inset, so messages would render between the composer and the dock.
 */
export function duoThreadMessageWouldShowBelowComposer(params: {
    windowHeight: number;
    postInputContainerHeight: number;
    composerBottomTabBarInset: number;
    composerTopY: number;
}): boolean {
    const effectiveInset = params.composerBottomTabBarInset > 0 ? params.composerBottomTabBarInset : 0;
    const listMarginTop = resolveDuoInvertedPostListMarginTop(params.postInputContainerHeight, effectiveInset);
    const visibleMessageFloorY = params.windowHeight - listMarginTop;
    return visibleMessageFloorY > params.composerTopY;
}

/** iOS `scrollIndicatorInsets.bottom` matching inverted list chrome (composer + optional dock + keyboard lift). */
export function resolveDuoInvertedPostListScrollIndicatorBottomInset(
    postInputContainerHeight: number,
    composerBottomTabBarInset: number,
    keyboardTranslateY = 0,
): number {
    const chromeBottom = resolveDuoInvertedPostListMarginTop(postInputContainerHeight, composerBottomTabBarInset);
    return chromeBottom + Math.max(keyboardTranslateY, 0);
}

/** True when the vertical scroll indicator would draw below the composer top edge. */
export function duoScrollIndicatorExtendsBelowComposer(params: {
    windowHeight: number;
    scrollIndicatorBottomInset: number;
    composerTopY: number;
}): boolean {
    const indicatorBottomY = params.windowHeight - params.scrollIndicatorBottomInset;
    return indicatorBottomY > params.composerTopY;
}

export function getActiveDivisionBoundaryY(state: DuoLayoutState): number | undefined {
    const division = state.division;
    if (!division?.isActive || division.height <= 0) {
        return undefined;
    }
    return division.y + (division.height / 2);
}

function roundLayoutDimension(value: number): number {
    return Math.round(value);
}

function divisionsEqual(lhs: DuoDivisionRegion | null, rhs: DuoDivisionRegion | null): boolean {
    if (!lhs && !rhs) {
        return true;
    }
    if (!lhs || !rhs) {
        return false;
    }
    return roundLayoutDimension(lhs.x) === roundLayoutDimension(rhs.x) &&
        roundLayoutDimension(lhs.y) === roundLayoutDimension(rhs.y) &&
        roundLayoutDimension(lhs.width) === roundLayoutDimension(rhs.width) &&
        roundLayoutDimension(lhs.height) === roundLayoutDimension(rhs.height) &&
        lhs.isActive === rhs.isActive;
}

function occlusionRegionSortKey(region: DuoOcclusionRegion): string {
    return [
        roundLayoutDimension(region.x),
        roundLayoutDimension(region.y),
        roundLayoutDimension(region.width),
        roundLayoutDimension(region.height),
        region.isActive ? '1' : '0',
    ].join(',');
}

function sortOcclusionRegions(regions: readonly DuoOcclusionRegion[]): DuoOcclusionRegion[] {
    return [...regions].sort((lhs, rhs) =>
        occlusionRegionSortKey(lhs).localeCompare(occlusionRegionSortKey(rhs)),
    );
}

function occlusionRegionsEqual(lhs: readonly DuoOcclusionRegion[], rhs: readonly DuoOcclusionRegion[]): boolean {
    const left = sortOcclusionRegions(lhs);
    const right = sortOcclusionRegions(rhs);
    if (left.length !== right.length) {
        return false;
    }
    for (let index = 0; index < left.length; index += 1) {
        if (!divisionsEqual(left[index], right[index])) {
            return false;
        }
    }
    return true;
}

function safeAreaInsetsEqual(lhs: DuoSafeAreaInsets | null, rhs: DuoSafeAreaInsets | null): boolean {
    if (!lhs && !rhs) {
        return true;
    }
    if (!lhs || !rhs) {
        return false;
    }
    return roundLayoutDimension(lhs.top) === roundLayoutDimension(rhs.top) &&
        roundLayoutDimension(lhs.left) === roundLayoutDimension(rhs.left) &&
        roundLayoutDimension(lhs.bottom) === roundLayoutDimension(rhs.bottom) &&
        roundLayoutDimension(lhs.right) === roundLayoutDimension(rhs.right);
}

/** Whether two layout snapshots would drive the same Duo UI decisions. */
export function duoLayoutStatesEqual(lhs: DuoLayoutState, rhs: DuoLayoutState): boolean {
    const left = normalizeDuoLayoutState(lhs);
    const right = normalizeDuoLayoutState(rhs);
    return roundLayoutDimension(left.width) === roundLayoutDimension(right.width) &&
        roundLayoutDimension(left.height) === roundLayoutDimension(right.height) &&
        left.horizontalSizeClass === right.horizontalSizeClass &&
        left.verticalSizeClass === right.verticalSizeClass &&
        left.hasDivisionCapability === right.hasDivisionCapability &&
        left.verticalBarEdge === right.verticalBarEdge &&
        safeAreaInsetsEqual(left.safeAreaInsets ?? null, right.safeAreaInsets ?? null) &&
        divisionsEqual(left.division ?? null, right.division ?? null) &&
        occlusionRegionsEqual(left.occlusionRegions ?? [], right.occlusionRegions ?? []);
}
