// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import RNUtils from '@mattermost/rnutils';
import {renderHook} from '@testing-library/react-native';
import {Platform} from 'react-native';

import {useDuoLayoutState} from '@hooks/duo_layout';
import {TabBarPose, resolveTabBarPose, usesDuoSystemTabBar} from '@utils/duo_layout';

import {useDuoSideTabBar} from './use_duo_side_tab_bar';

import type {DuoLayoutState} from '@mattermost/rnutils';
import type {BottomTabBarProps} from '@react-navigation/bottom-tabs';

type HookProps = Parameters<typeof useDuoSideTabBar>[0];

jest.mock('@mattermost/rnutils', () => ({
    __esModule: true,
    default: {
        updateDuoSideTabBar: jest.fn(),
        isRunningInSplitView: jest.fn(() => false),
        getWindowDimensions: jest.fn(() => ({height: 800, width: 600})),
    },
    isRunningInSplitView: jest.fn(() => false),
    getWindowDimensions: jest.fn(() => ({height: 800, width: 600})),
}));

jest.mock('@hooks/duo_layout', () => ({
    useDuoLayoutState: jest.fn(),
}));

jest.mock('./use_home_tab_badge', () => ({
    useHomeTabBadge: jest.fn(() => 0),
}));

const updateDuoSideTabBar = jest.mocked(RNUtils.updateDuoSideTabBar);
const useDuoLayoutStateMock = jest.mocked(useDuoLayoutState);

const theme = {
    buttonBg: '#1164aa',
    centerChannelColor: '#3f4350',
} as Theme;

const tabRoutes = [
    {key: 'home-key', name: 'ChannelList'},
    {key: 'search-key', name: 'Search'},
    {key: 'mentions-key', name: 'Mentions'},
    {key: 'saved-key', name: 'SavedMessages'},
    {key: 'account-key', name: 'Account'},
] as const;

const navigation = {
    navigate: jest.fn(),
    emit: jest.fn(() => ({defaultPrevented: false})),
};

function duoState(partial: Partial<DuoLayoutState> & Pick<DuoLayoutState, 'width' | 'height'>): DuoLayoutState {
    return {
        horizontalSizeClass: 'compact',
        verticalSizeClass: 'regular',
        hasDivisionCapability: false,
        division: null,
        ...partial,
    };
}

const portraitFoldStackState = duoState({
    width: 640,
    height: 900,
    hasDivisionCapability: true,
    division: {x: 0, y: 430, width: 640, height: 40, isActive: true},
    verticalBarEdge: 'unspecified',
});

const sidePoseState = duoState({
    width: 956,
    height: 640,
    horizontalSizeClass: 'regular',
    hasDivisionCapability: true,
    verticalBarEdge: 'trailing',
});

const singleColumnState = duoState({
    width: 402,
    height: 874,
    horizontalSizeClass: 'compact',
    hasDivisionCapability: true,
});

function makeTabState(activeIndex: number): BottomTabBarProps['state'] {
    return {
        index: activeIndex,
        routes: [...tabRoutes],
        history: [{type: 'route' as const, key: tabRoutes[activeIndex].key}],
        key: 'tab',
        routeNames: tabRoutes.map((route) => route.name),
        type: 'tab',
        stale: false,
        preloadedRouteKeys: [],
    } as BottomTabBarProps['state'];
}

describe('useDuoSideTabBar', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        Platform.OS = 'ios';
        useDuoLayoutStateMock.mockReturnValue(sidePoseState);
    });

    it('does not hide the dock when the active tab index changes', () => {
        const {rerender} = renderHook(
            ({activeIndex}) => useDuoSideTabBar({
                state: makeTabState(activeIndex),
                navigation: navigation as never,
                tabs: [...tabRoutes] as never,
                theme,
            }),
            {initialProps: {activeIndex: 0}},
        );

        updateDuoSideTabBar.mockClear();

        rerender({activeIndex: 2});

        const hiddenCalls = updateDuoSideTabBar.mock.calls.filter((call) => call[0].visible === false);
        expect(hiddenCalls).toHaveLength(0);
        expect(updateDuoSideTabBar).toHaveBeenCalledWith(expect.objectContaining({
            visible: true,
            selectedIndex: 2,
        }));
    });

    it('does not hide the dock when the active tab changes on portrait fold stack', () => {
        useDuoLayoutStateMock.mockReturnValue(portraitFoldStackState);
        expect(usesDuoSystemTabBar(portraitFoldStackState)).toBe(true);
        expect(resolveTabBarPose(portraitFoldStackState)).toBe(TabBarPose.Bottom);

        const {rerender} = renderHook(
            ({activeIndex}) => useDuoSideTabBar({
                state: makeTabState(activeIndex),
                navigation: navigation as never,
                tabs: [...tabRoutes] as never,
                theme,
            }),
            {initialProps: {activeIndex: 0}},
        );

        updateDuoSideTabBar.mockClear();

        rerender({activeIndex: 1});

        const hiddenCalls = updateDuoSideTabBar.mock.calls.filter((call) => call[0].visible === false);
        expect(hiddenCalls).toHaveLength(0);
        expect(updateDuoSideTabBar).toHaveBeenCalledWith(expect.objectContaining({
            visible: true,
            selectedIndex: 1,
        }));
    });

    it('shows the native dock on portrait fold stack', () => {
        useDuoLayoutStateMock.mockReturnValue(portraitFoldStackState);

        renderHook(() => useDuoSideTabBar({
            state: makeTabState(0),
            navigation: navigation as never,
            tabs: [...tabRoutes] as never,
            theme,
        }));

        expect(updateDuoSideTabBar).toHaveBeenCalledWith(expect.objectContaining({visible: true}));
    });

    it('does not show the native dock on single column', () => {
        useDuoLayoutStateMock.mockReturnValue(singleColumnState);
        expect(usesDuoSystemTabBar(singleColumnState)).toBe(false);

        const result = renderHook(() => useDuoSideTabBar({
            state: makeTabState(0),
            navigation: navigation as never,
            tabs: [...tabRoutes] as never,
            theme,
        }));

        expect(result.result.current).toBe(false);
        const shownCalls = updateDuoSideTabBar.mock.calls.filter((call) => call[0].visible === true);
        expect(shownCalls).toHaveLength(0);
    });

    it('does not hide the dock when switching between side and portrait fold stack poses', () => {
        const props: HookProps = {
            state: makeTabState(0),
            navigation: navigation as unknown as HookProps['navigation'],
            tabs: [...tabRoutes] as HookProps['tabs'],
            theme,
        };

        const {rerender} = renderHook(
            () => useDuoSideTabBar(props),
        );

        updateDuoSideTabBar.mockClear();
        useDuoLayoutStateMock.mockReturnValue(portraitFoldStackState);
        rerender(props);

        const hiddenCalls = updateDuoSideTabBar.mock.calls.filter((call) => call[0].visible === false);
        expect(hiddenCalls).toHaveLength(0);
    });

    it('hides the dock when leaving every system tab bar pose', () => {
        const props: HookProps = {
            state: makeTabState(0),
            navigation: navigation as unknown as HookProps['navigation'],
            tabs: [...tabRoutes] as HookProps['tabs'],
            theme,
        };

        const {rerender} = renderHook(
            (hookProps: HookProps) => useDuoSideTabBar(hookProps),
            {initialProps: props},
        );

        updateDuoSideTabBar.mockClear();
        useDuoLayoutStateMock.mockReturnValue(singleColumnState);
        rerender(props);

        expect(updateDuoSideTabBar).toHaveBeenCalledWith(expect.objectContaining({visible: false}));
    });
});
