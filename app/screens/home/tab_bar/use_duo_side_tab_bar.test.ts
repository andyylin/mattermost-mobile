// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import RNUtils from '@mattermost/rnutils';
import {renderHook} from '@testing-library/react-native';
import {Platform} from 'react-native';

import {useTabBarPose} from '@hooks/duo_layout';
import {TabBarPose} from '@utils/duo_layout';

import {useDuoSideTabBar} from './use_duo_side_tab_bar';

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
    useTabBarPose: jest.fn(),
}));

jest.mock('./use_home_tab_badge', () => ({
    useHomeTabBadge: jest.fn(() => 0),
}));

const updateDuoSideTabBar = jest.mocked(RNUtils.updateDuoSideTabBar);
const useTabBarPoseMock = jest.mocked(useTabBarPose);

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
        useTabBarPoseMock.mockReturnValue(TabBarPose.Side);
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

    it('hides the dock when leaving the side tab bar pose', () => {
        useTabBarPoseMock.mockReturnValue(TabBarPose.Side);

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
        useTabBarPoseMock.mockReturnValue(TabBarPose.Bottom);
        rerender(props);

        expect(updateDuoSideTabBar).toHaveBeenCalledWith(expect.objectContaining({visible: false}));
    });
});
