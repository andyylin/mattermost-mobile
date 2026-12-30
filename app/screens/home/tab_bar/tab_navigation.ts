// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {DeviceEventEmitter} from 'react-native';

import {Navigation as NavigationConstants} from '@constants';

import type {BottomTabBarProps} from '@react-navigation/bottom-tabs';

type TabState = BottomTabBarProps['state'];
type TabNavigation = BottomTabBarProps['navigation'];
type TabRoute = TabState['routes'][number];

export function getTabDirection(tabs: TabRoute[], history: TabState['history'], targetIndex: number): 'left' | 'right' {
    const lastTab = history[history.length - 1];
    const lastIndex = tabs.findIndex((route) => route.key === lastTab.key);
    return lastIndex < targetIndex ? 'right' : 'left';
}

export function navigateToTabByName(
    navigation: TabNavigation,
    state: TabState,
    screen: string,
    params: Record<string, unknown> = {},
) {
    const routeIndex = state.routes.findIndex((route) => route.name === screen);
    const route = state.routes[routeIndex];
    if (!route) {
        return;
    }
    const direction = getTabDirection(state.routes, state.history, routeIndex);
    const event = navigation.emit({
        type: 'tabPress',
        target: screen,
        canPreventDefault: true,
    });
    if (!event.defaultPrevented) {
        navigation.navigate({params: {direction, ...params}, name: route.name, merge: false});
    }
}

export function pressTabAtIndex(
    navigation: TabNavigation,
    tabs: TabRoute[],
    history: TabState['history'],
    activeTabIndex: number,
    index: number,
    route: TabRoute,
) {
    const direction = getTabDirection(tabs, history, index);
    const event = navigation.emit({
        type: 'tabPress',
        target: route.key,
        canPreventDefault: true,
    });
    DeviceEventEmitter.emit(NavigationConstants.TAB_PRESSED);
    if (activeTabIndex !== index && !event.defaultPrevented) {
        navigation.navigate({params: {direction}, name: route.name, merge: false});
    }
}
