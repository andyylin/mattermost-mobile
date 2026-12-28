// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {type DuoLayoutState} from '@mattermost/rnutils';

import {BOTTOM_TAB_HEIGHT} from '@constants/view';

import {DuoLayoutMode, DUO_COMPOSER_DOCK_MAX_GAP_PT, DUO_INNER_PORTRAIT_BOTTOM_DOCK_TOP_Y, duoLayoutStatesEqual, duoNavigationHeaderCornerControlClearsObstruction, duoScrollIndicatorExtendsBelowComposer, duoThreadMessageWouldShowBelowComposer, isDuoOuterCompactWindow, measureDuoComposerDockGap, resolveChannelListTabletWidth, resolveDuoComposerBottomTabBarInset, resolveDuoCornerControlInsetTop, resolveDuoHeaderTrailingInset, resolveDuoHomeChannelListCornerControlInsetTop, resolveDuoInvertedPostListMarginTop, resolveDuoInvertedPostListScrollIndicatorBottomInset, resolveDuoLayoutMode, resolveDuoMessageColumnHorizontalInsets, resolveDuoNavigationHeaderCornerControlTop, resolveHomeSplitTopSpacerHeight, resolveObstructedDepthFromTop, resolveTabBarPose, resolveTabletSidebarBaseWidth, TabBarPose, usesDuoInnerPortraitCornerInsets, usesDuoMessageColumnHorizontalInsets, usesDuoSystemTabBar} from './duo_layout';

function state(partial: Partial<DuoLayoutState> & Pick<DuoLayoutState, 'width' | 'height'>): DuoLayoutState {
    return {
        horizontalSizeClass: 'compact',
        verticalSizeClass: 'regular',
        hasDivisionCapability: false,
        division: null,
        ...partial,
    };
}

describe('isDuoOuterCompactWindow', () => {
    it('should treat the outer portrait cover as compact and the inner portrait as wide', () => {
        expect(isDuoOuterCompactWindow(466, 678)).toBe(true);
        expect(isDuoOuterCompactWindow(402, 874)).toBe(true);
        expect(isDuoOuterCompactWindow(669, 951)).toBe(false);
        expect(isDuoOuterCompactWindow(956, 640)).toBe(false);
    });
});

describe('duo layout equality', () => {
    it('should treat sub-point dimension noise as the same pose', () => {
        const base = state({
            width: 669,
            height: 951,
            horizontalSizeClass: 'regular',
            hasDivisionCapability: true,
            verticalBarEdge: 'trailing',
            safeAreaInsets: {top: 59, left: 0, bottom: 34, right: 0},
        });
        const jitter = {...base, width: 669.4, height: 950.6};
        expect(duoLayoutStatesEqual(base, jitter)).toBe(true);
    });

    it('should treat occlusion regions as equal regardless of order', () => {
        const regionA = {
            x: 12,
            y: 8,
            width: 40,
            height: 20,
            isActive: true,
        };
        const regionB = {
            x: 380,
            y: 0,
            width: 84,
            height: 174,
            isActive: true,
        };
        const base = state({
            width: 669,
            height: 951,
            horizontalSizeClass: 'regular',
            hasDivisionCapability: true,
            occlusionRegions: [regionA, regionB],
        });
        const reordered = {...base, occlusionRegions: [regionB, regionA]};
        expect(duoLayoutStatesEqual(base, reordered)).toBe(true);
    });

    it('should detect when the tab bar pose edge changes', () => {
        const base = state({
            width: 669,
            height: 951,
            horizontalSizeClass: 'regular',
            hasDivisionCapability: true,
            verticalBarEdge: 'unspecified',
        });
        const sideDock = {...base, verticalBarEdge: 'trailing' as const};
        expect(duoLayoutStatesEqual(base, sideDock)).toBe(false);
    });
});

describe('resolveDuoLayoutMode', () => {
    it('should use a single column on a compact closed outer display', () => {
        const mode = resolveDuoLayoutMode(state({
            width: 402,
            height: 874,
            horizontalSizeClass: 'compact',
        }));
        expect(mode).toBe(DuoLayoutMode.SingleColumn);
    });

    it('should use side-by-side on open inner landscape with division capability', () => {
        const mode = resolveDuoLayoutMode(state({
            width: 956,
            height: 640,
            horizontalSizeClass: 'regular',
            hasDivisionCapability: true,
        }));
        expect(mode).toBe(DuoLayoutMode.SideBySide);
    });

    it('should keep side-by-side when partially folded in landscape', () => {
        const mode = resolveDuoLayoutMode(state({
            width: 900,
            height: 700,
            horizontalSizeClass: 'regular',
            hasDivisionCapability: true,
            division: {x: 430, y: 0, width: 40, height: 700, isActive: true},
        }));
        expect(mode).toBe(DuoLayoutMode.SideBySide);
    });

    it('should stack content around a horizontal fold in portrait', () => {
        const mode = resolveDuoLayoutMode(state({
            width: 640,
            height: 900,
            horizontalSizeClass: 'compact',
            hasDivisionCapability: true,
            division: {x: 0, y: 430, width: 640, height: 40, isActive: true},
        }));
        expect(mode).toBe(DuoLayoutMode.PortraitFoldStack);
    });

    it('should use side-by-side on open inner portrait with division capability', () => {
        const mode = resolveDuoLayoutMode(state({
            width: 669,
            height: 951,
            horizontalSizeClass: 'regular',
            hasDivisionCapability: true,
        }));
        expect(mode).toBe(DuoLayoutMode.SideBySide);
    });
});

describe('resolveTabBarPose', () => {
    it('should use the bottom bar on non-Duo phones', () => {
        expect(resolveTabBarPose(state({width: 390, height: 844}))).toBe(TabBarPose.Bottom);
    });

    it('should follow the system vertical bar edge only', () => {
        expect(resolveTabBarPose(state({
            width: 466,
            height: 678,
            verticalBarEdge: 'trailing',
        }))).toBe(TabBarPose.Side);

        expect(resolveTabBarPose(state({
            width: 466,
            height: 678,
            verticalBarEdge: 'leading',
        }))).toBe(TabBarPose.Side);

        expect(resolveTabBarPose(state({
            width: 956,
            height: 640,
            horizontalSizeClass: 'regular',
            hasDivisionCapability: true,
            verticalBarEdge: 'trailing',
        }))).toBe(TabBarPose.Side);

        expect(resolveTabBarPose(state({
            width: 640,
            height: 900,
            horizontalSizeClass: 'compact',
            hasDivisionCapability: true,
            verticalBarEdge: 'unspecified',
        }))).toBe(TabBarPose.Bottom);

        expect(resolveTabBarPose(state({
            width: 402,
            height: 874,
            hasDivisionCapability: true,
        }))).toBe(TabBarPose.Bottom);
    });
});

describe('resolveTabletSidebarBaseWidth', () => {
    it('should use a slimmer sidebar on open inner portrait', () => {
        const openInnerPortrait = state({
            width: 669,
            height: 951,
            horizontalSizeClass: 'regular',
            hasDivisionCapability: true,
        });
        expect(resolveDuoLayoutMode(openInnerPortrait)).toBe(DuoLayoutMode.SideBySide);
        expect(resolveTabBarPose(openInnerPortrait)).toBe(TabBarPose.Bottom);
        expect(resolveTabletSidebarBaseWidth(false, openInnerPortrait)).toBe(187);
        expect(usesDuoSystemTabBar(openInnerPortrait)).toBe(true);
    });

    it('should keep the tablet sidebar width on duo inner landscape', () => {
        const innerLandscape = state({
            width: 956,
            height: 640,
            horizontalSizeClass: 'regular',
            hasDivisionCapability: true,
        });
        expect(resolveTabletSidebarBaseWidth(false, innerLandscape)).toBe(320);
    });

    it('should keep the tablet sidebar width on iPad', () => {
        const openInnerPortrait = state({
            width: 669,
            height: 951,
            horizontalSizeClass: 'regular',
            hasDivisionCapability: true,
        });
        expect(resolveTabletSidebarBaseWidth(true, openInnerPortrait)).toBe(320);
    });
});

describe('resolveHomeSplitTopSpacerHeight', () => {
    it('should use a short clearance on open inner portrait instead of the full top inset', () => {
        const openInnerPortrait = state({
            width: 669,
            height: 951,
            horizontalSizeClass: 'regular',
            hasDivisionCapability: true,
        });
        expect(resolveHomeSplitTopSpacerHeight(59, openInnerPortrait)).toBe(8);
    });

    it('should keep the safe-area top inset on duo inner landscape', () => {
        const innerLandscape = state({
            width: 956,
            height: 640,
            horizontalSizeClass: 'regular',
            hasDivisionCapability: true,
        });
        expect(resolveHomeSplitTopSpacerHeight(59, innerLandscape)).toBe(59);
    });
});

describe('resolveDuoCornerControlInsetTop', () => {
    const openInnerPortrait = state({
        width: 669,
        height: 951,
        horizontalSizeClass: 'regular',
        hasDivisionCapability: true,
        safeAreaInsets: {top: 59, left: 0, bottom: 34, right: 0},
    });

    it('should not inset corner controls outside inner portrait', () => {
        const innerLandscape = state({
            width: 956,
            height: 640,
            horizontalSizeClass: 'regular',
            hasDivisionCapability: true,
            safeAreaInsets: {top: 59, left: 0, bottom: 34, right: 0},
        });
        expect(resolveDuoCornerControlInsetTop(innerLandscape, 'trailing', 0)).toBe(0);
    });

    it('should push trailing controls below the obstructed corner on inner portrait', () => {
        expect(resolveDuoCornerControlInsetTop(openInnerPortrait, 'trailing', 0)).toBe(51);
        expect(resolveDuoCornerControlInsetTop(openInnerPortrait, 'trailing', 18)).toBe(41);
    });

    it('should respect active occlusion regions on the matching side', () => {
        const withCameraOcclusion = state({
            ...openInnerPortrait,
            occlusionRegions: [{
                x: 580,
                y: 12,
                width: 72,
                height: 36,
                isActive: true,
            }],
        });
        expect(resolveObstructedDepthFromTop(withCameraOcclusion, 'trailing')).toBe(59);
        expect(resolveObstructedDepthFromTop(withCameraOcclusion, 'leading')).toBe(59);
        expect(resolveDuoCornerControlInsetTop(withCameraOcclusion, 'trailing', 8)).toBe(51);
    });
});

describe('resolveDuoHomeChannelListCornerControlInsetTop', () => {
    const openInnerPortrait = state({
        width: 669,
        height: 951,
        horizontalSizeClass: 'regular',
        hasDivisionCapability: true,
        verticalBarEdge: 'unspecified',
        safeAreaInsets: {top: 59, left: 0, bottom: 34, right: 0},
    });

    it('should not add band padding below titles on inner portrait bottom dock', () => {
        expect(resolveDuoCornerControlInsetTop(openInnerPortrait, 'trailing', 18)).toBeGreaterThan(0);
        expect(resolveDuoHomeChannelListCornerControlInsetTop(openInnerPortrait, 'trailing', 59)).toBe(0);
    });
});

describe('resolveDuoNavigationHeaderCornerControlTop', () => {
    const openInnerPortrait = state({
        width: 669,
        height: 951,
        horizontalSizeClass: 'regular',
        hasDivisionCapability: true,
        safeAreaInsets: {top: 59, left: 0, bottom: 34, right: 0},
    });

    it('should place the control top edge below the obstructed region', () => {
        expect(resolveDuoNavigationHeaderCornerControlTop(openInnerPortrait, 'trailing')).toBe(63);
        expect(duoNavigationHeaderCornerControlClearsObstruction(openInnerPortrait, 'trailing')).toBe(true);
    });

    it('should skip corner insets when the tab bar is docked on the side', () => {
        const sideDockPortrait = state({
            ...openInnerPortrait,
            verticalBarEdge: 'trailing',
        });
        expect(usesDuoInnerPortraitCornerInsets(sideDockPortrait)).toBe(false);
        expect(resolveDuoNavigationHeaderCornerControlTop(sideDockPortrait, 'trailing')).toBe(0);
        expect(resolveDuoCornerControlInsetTop(sideDockPortrait, 'trailing', 18)).toBe(0);
    });
});

describe('resolveDuoHeaderTrailingInset', () => {
    it('should inset trailing header controls on the outer portrait side dock', () => {
        const outerPortrait = state({
            width: 466,
            height: 678,
            horizontalSizeClass: 'compact',
            verticalBarEdge: 'trailing',
            safeAreaInsets: {top: 0, left: 0, bottom: 34, right: 84},
            occlusionRegions: [{
                x: 382,
                y: 0,
                width: 84,
                height: 174,
                isActive: true,
            }],
        });
        expect(resolveDuoHeaderTrailingInset(outerPortrait)).toBe(84);
    });

    it('should keep the existing trailing inset on inner portrait and landscape', () => {
        const innerPortrait = state({
            width: 669,
            height: 951,
            horizontalSizeClass: 'regular',
            hasDivisionCapability: true,
            safeAreaInsets: {top: 82, left: 0, bottom: 34, right: 0},
        });
        const landscape = state({
            width: 956,
            height: 640,
            horizontalSizeClass: 'regular',
            hasDivisionCapability: true,
            verticalBarEdge: 'trailing',
            safeAreaInsets: {top: 0, left: 0, bottom: 21, right: 59},
        });
        expect(resolveDuoHeaderTrailingInset(innerPortrait)).toBe(0);
        expect(resolveDuoHeaderTrailingInset(landscape)).toBe(0);
    });
});

describe('resolveDuoMessageColumnHorizontalInsets', () => {
    it('should inset both edges in landscape when the side tab pill is on the trailing edge', () => {
        const landscape = state({
            width: 956,
            height: 640,
            horizontalSizeClass: 'regular',
            hasDivisionCapability: true,
            verticalBarEdge: 'trailing',
            safeAreaInsets: {top: 0, left: 12, bottom: 21, right: 59},
        });
        expect(resolveDuoMessageColumnHorizontalInsets(landscape)).toEqual({leading: 12, trailing: 72});
        expect(usesDuoMessageColumnHorizontalInsets(landscape)).toBe(true);
    });

    it('should inset the leading edge when the pill sits on the leading edge', () => {
        const landscape = state({
            width: 956,
            height: 640,
            horizontalSizeClass: 'regular',
            hasDivisionCapability: true,
            verticalBarEdge: 'leading',
            safeAreaInsets: {top: 0, left: 59, bottom: 21, right: 12},
        });
        expect(resolveDuoMessageColumnHorizontalInsets(landscape)).toEqual({leading: 72, trailing: 12});
    });

    it('should reserve the side tab capsule width when landscape safe area understates the pill', () => {
        const landscape = state({
            width: 956,
            height: 640,
            horizontalSizeClass: 'regular',
            hasDivisionCapability: true,
            verticalBarEdge: 'trailing',
            safeAreaInsets: {top: 0, left: 0, bottom: 21, right: 0},
            occlusionRegions: [],
        });
        expect(resolveDuoMessageColumnHorizontalInsets(landscape)).toEqual({leading: 0, trailing: 72});
    });

    it('should inset the trailing message column when the side dock is visible but verticalBarEdge is unspecified', () => {
        const landscape = state({
            width: 956,
            height: 640,
            horizontalSizeClass: 'regular',
            hasDivisionCapability: true,
            verticalBarEdge: 'unspecified',
            safeAreaInsets: {top: 0, left: 12, bottom: 21, right: 0},
            occlusionRegions: [],
        });
        expect(resolveDuoMessageColumnHorizontalInsets(landscape)).toEqual({leading: 12, trailing: 72});
        expect(usesDuoMessageColumnHorizontalInsets(landscape)).toBe(true);
    });

    it('should respect trailing occlusion regions beyond the reported safe area', () => {
        const landscape = state({
            width: 956,
            height: 640,
            horizontalSizeClass: 'regular',
            hasDivisionCapability: true,
            verticalBarEdge: 'trailing',
            safeAreaInsets: {top: 0, left: 0, bottom: 21, right: 48},
            occlusionRegions: [{
                x: 884,
                y: 200,
                width: 72,
                height: 360,
                isActive: true,
            }],
        });
        expect(resolveDuoMessageColumnHorizontalInsets(landscape)).toEqual({leading: 0, trailing: 72});
    });

    it('should skip message column insets on inner portrait and bottom dock', () => {
        const innerPortrait = state({
            width: 669,
            height: 951,
            horizontalSizeClass: 'regular',
            hasDivisionCapability: true,
            verticalBarEdge: 'unspecified',
            safeAreaInsets: {top: 82, left: 0, bottom: 34, right: 0},
        });
        const portraitSideDock = state({
            width: 466,
            height: 678,
            horizontalSizeClass: 'compact',
            verticalBarEdge: 'trailing',
            safeAreaInsets: {top: 0, left: 0, bottom: 34, right: 84},
        });
        expect(resolveDuoMessageColumnHorizontalInsets(innerPortrait)).toEqual({leading: 0, trailing: 0});
        expect(resolveDuoMessageColumnHorizontalInsets(portraitSideDock)).toEqual({leading: 0, trailing: 0});
        expect(usesDuoMessageColumnHorizontalInsets(innerPortrait)).toBe(false);
    });
});

describe('resolveChannelListTabletWidth', () => {
    it('should keep full inner portrait width for the names column regardless of team count', () => {
        const openInnerPortrait = state({
            width: 669,
            height: 951,
            horizontalSizeClass: 'regular',
            hasDivisionCapability: true,
        });
        expect(resolveChannelListTabletWidth(false, true, openInnerPortrait)).toBe(187);
        expect(resolveChannelListTabletWidth(false, false, openInnerPortrait)).toBe(187);
    });

    it('should subtract the team sidebar on landscape and iPad when multiple teams are shown', () => {
        const innerLandscape = state({
            width: 956,
            height: 640,
            horizontalSizeClass: 'regular',
            hasDivisionCapability: true,
        });
        expect(resolveChannelListTabletWidth(false, true, innerLandscape)).toBe(248);
        expect(resolveChannelListTabletWidth(true, true, innerLandscape)).toBe(248);
    });
});

describe('duo composer dock gap', () => {
    const openInnerPortrait = state({
        width: 669,
        height: 951,
        horizontalSizeClass: 'regular',
        hasDivisionCapability: true,
        safeAreaInsets: {top: 0, left: 0, right: 0, bottom: 31},
    });
    const runtimeSafeBottom = 31;
    const composerHeight = 95;
    const composerBottomTabBarInset = resolveDuoComposerBottomTabBarInset(openInnerPortrait, runtimeSafeBottom);

    it('should match the observed inner-portrait dock top for this pose', () => {
        expect(openInnerPortrait.height - composerBottomTabBarInset).toBe(DUO_INNER_PORTRAIT_BOTTOM_DOCK_TOP_Y);
    });

    it('should leave no gap between the composer bottom and the dock top', () => {
        const composerBottomY = openInnerPortrait.height - composerBottomTabBarInset;
        expect(measureDuoComposerDockGap(composerBottomY, DUO_INNER_PORTRAIT_BOTTOM_DOCK_TOP_Y)).
            toBeLessThanOrEqual(DUO_COMPOSER_DOCK_MAX_GAP_PT);
    });

    it('should fail when an extra tab bar height inflates the composer lift', () => {
        const inflatedComposerBottomY = openInnerPortrait.height - (composerBottomTabBarInset + BOTTOM_TAB_HEIGHT);
        expect(measureDuoComposerDockGap(inflatedComposerBottomY, DUO_INNER_PORTRAIT_BOTTOM_DOCK_TOP_Y)).
            toBeGreaterThan(DUO_COMPOSER_DOCK_MAX_GAP_PT);
    });

    it('should inset the scroll indicator to the composer top on inner portrait', () => {
        const composerBottomY = openInnerPortrait.height - composerBottomTabBarInset;
        const composerTopY = composerBottomY - composerHeight;
        const indicatorBottomInset = resolveDuoInvertedPostListScrollIndicatorBottomInset(
            composerHeight,
            composerBottomTabBarInset,
            0,
        );

        expect(indicatorBottomInset).toBe(resolveDuoInvertedPostListMarginTop(composerHeight, composerBottomTabBarInset));
        expect(duoScrollIndicatorExtendsBelowComposer({
            windowHeight: openInnerPortrait.height,
            scrollIndicatorBottomInset: indicatorBottomInset,
            composerTopY,
        })).toBe(false);

        const composerOnlyInset = resolveDuoInvertedPostListScrollIndicatorBottomInset(composerHeight, 0, 0);
        expect(duoScrollIndicatorExtendsBelowComposer({
            windowHeight: openInnerPortrait.height,
            scrollIndicatorBottomInset: composerOnlyInset,
            composerTopY,
        })).toBe(true);
    });

    it('should keep inverted thread text from drawing between the composer and the dock', () => {
        const composerBottomY = openInnerPortrait.height - composerBottomTabBarInset;
        const composerTopY = composerBottomY - composerHeight;

        expect(duoThreadMessageWouldShowBelowComposer({
            windowHeight: openInnerPortrait.height,
            postInputContainerHeight: composerHeight,
            composerBottomTabBarInset,
            composerTopY,
        })).toBe(false);

        expect(resolveDuoInvertedPostListMarginTop(composerHeight, composerBottomTabBarInset)).
            toBe(composerHeight + composerBottomTabBarInset);

        expect(duoThreadMessageWouldShowBelowComposer({
            windowHeight: openInnerPortrait.height,
            postInputContainerHeight: composerHeight,
            composerBottomTabBarInset: 0,
            composerTopY,
        })).toBe(true);
    });
});

describe('resolveDuoComposerBottomTabBarInset', () => {
    it('should clear the Liquid Glass bottom dock on open inner portrait', () => {
        const openInnerPortrait = state({
            width: 669,
            height: 951,
            horizontalSizeClass: 'regular',
            hasDivisionCapability: true,
        });
        expect(resolveDuoComposerBottomTabBarInset(openInnerPortrait)).toBe(BOTTOM_TAB_HEIGHT);
        expect(resolveDuoComposerBottomTabBarInset(openInnerPortrait, 31)).toBe(BOTTOM_TAB_HEIGHT + 31);
        expect(resolveDuoComposerBottomTabBarInset(openInnerPortrait, 83)).toBe(83);
        expect(resolveDuoComposerBottomTabBarInset(state({
            ...openInnerPortrait,
            safeAreaInsets: {top: 0, left: 0, right: 0, bottom: 34},
        }), 0)).toBe(BOTTOM_TAB_HEIGHT + 34);
        expect(resolveDuoComposerBottomTabBarInset(state({
            ...openInnerPortrait,
            safeAreaInsets: {top: 0, left: 0, right: 0, bottom: 83},
        }), 0)).toBe(83);
    });

    it('should not add bottom inset when the dock is on the side', () => {
        expect(resolveDuoComposerBottomTabBarInset(state({
            width: 956,
            height: 640,
            horizontalSizeClass: 'regular',
            hasDivisionCapability: true,
            verticalBarEdge: 'trailing',
        }))).toBe(0);
    });

    it('should not add bottom inset on the outer portrait cover', () => {
        expect(resolveDuoComposerBottomTabBarInset(state({
            width: 402,
            height: 874,
            horizontalSizeClass: 'compact',
            hasDivisionCapability: true,
        }))).toBe(0);
    });
});

describe('usesDuoSystemTabBar', () => {
    it('should use the native bar on portrait fold stack', () => {
        expect(usesDuoSystemTabBar(state({
            width: 640,
            height: 900,
            horizontalSizeClass: 'compact',
            hasDivisionCapability: true,
            division: {x: 0, y: 430, width: 640, height: 40, isActive: true},
            verticalBarEdge: 'unspecified',
        }))).toBe(true);
    });

    it('should not use the native bar on a single-column cover display', () => {
        expect(usesDuoSystemTabBar(state({
            width: 402,
            height: 874,
            horizontalSizeClass: 'compact',
            hasDivisionCapability: true,
        }))).toBe(false);
    });

    it('should use the native bar when the system places the dock on the side', () => {
        expect(usesDuoSystemTabBar(state({
            width: 956,
            height: 640,
            horizontalSizeClass: 'regular',
            hasDivisionCapability: true,
            verticalBarEdge: 'trailing',
        }))).toBe(true);
    });

    it('should use the native bar on open inner portrait side-by-side', () => {
        const openInnerPortrait = state({
            width: 669,
            height: 951,
            horizontalSizeClass: 'regular',
            hasDivisionCapability: true,
        });
        expect(resolveDuoLayoutMode(openInnerPortrait)).toBe(DuoLayoutMode.SideBySide);
        expect(resolveTabBarPose(openInnerPortrait)).toBe(TabBarPose.Bottom);
        expect(usesDuoSystemTabBar(openInnerPortrait)).toBe(true);
    });
});
