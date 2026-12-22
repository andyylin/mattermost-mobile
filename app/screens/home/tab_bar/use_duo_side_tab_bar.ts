// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import RNUtils, {type DuoSideTabBarUpdate} from '@mattermost/rnutils';
import {useEffect, useMemo} from 'react';
import {DeviceEventEmitter, Platform} from 'react-native';

import {useDuoLayoutState} from '@hooks/duo_layout';
import {usesDuoSystemTabBar} from '@utils/duo_layout';
import {changeOpacity} from '@utils/theme';

import {pressTabAtIndex} from './tab_navigation';
import {useHomeTabBadge} from './use_home_tab_badge';

import type {BottomTabBarProps} from '@react-navigation/bottom-tabs';

type Params = Pick<BottomTabBarProps, 'state' | 'navigation'> & {
    theme: Theme;
    tabs: BottomTabBarProps['state']['routes'];
};

function hiddenDockUpdate(theme: Theme): DuoSideTabBarUpdate {
    return {
        visible: false,
        selectedIndex: 0,
        accentColor: theme.buttonBg,
        mutedColor: theme.centerChannelColor,
        badges: [],
    };
}

export function useDuoSideTabBar({state, navigation, tabs, theme}: Params) {
    const duoLayout = useDuoLayoutState();
    const usesNativeSideBar = Platform.OS === 'ios' && usesDuoSystemTabBar(duoLayout);
    const activeTabIndex = Math.max(0, tabs.findIndex((route) => route.key === state.routes[state.index]?.key));
    const homeBadge = useHomeTabBadge(activeTabIndex === 0);

    const hiddenUpdate = useMemo(() => hiddenDockUpdate(theme), [theme]);

    // Hide the dock only when leaving every system-bar pose (or unmounting), not on tab or badge changes.
    useEffect(() => {
        if (usesNativeSideBar) {
            return () => {
                RNUtils.updateDuoSideTabBar(hiddenUpdate);
            };
        }

        RNUtils.updateDuoSideTabBar(hiddenUpdate);
        return undefined;
    }, [hiddenUpdate, usesNativeSideBar]);

    useEffect(() => {
        if (!usesNativeSideBar) {
            return;
        }

        const badges = tabs.map((_, index) => (index === 0 ? homeBadge : 0));
        RNUtils.updateDuoSideTabBar({
            visible: true,
            selectedIndex: activeTabIndex,
            accentColor: theme.buttonBg,
            mutedColor: changeOpacity(theme.centerChannelColor, 1),
            badges,
        });
    }, [activeTabIndex, homeBadge, tabs, theme.buttonBg, theme.centerChannelColor, usesNativeSideBar]);

    useEffect(() => {
        if (!usesNativeSideBar) {
            return undefined;
        }

        const subscription = DeviceEventEmitter.addListener('DuoSideTabBarPressed', ({index}: {index: number}) => {
            const route = tabs[index];
            if (route) {
                pressTabAtIndex(navigation, tabs, state.history, activeTabIndex, index, route);
            }
        });

        return () => subscription.remove();
    }, [activeTabIndex, navigation, state.history, tabs, usesNativeSideBar]);

    return usesNativeSideBar;
}
