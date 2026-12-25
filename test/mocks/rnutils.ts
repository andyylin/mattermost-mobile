// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

const defaultDuoLayoutState = {
    width: 402,
    height: 874,
    horizontalSizeClass: 'compact' as const,
    verticalSizeClass: 'regular' as const,
    hasDivisionCapability: false,
    division: null,
};

const RNUtilsMock = {
    getConstants: jest.fn(() => ({
        appGroupIdentifier: 'group.mattermost.rnbeta',
        appGroupSharedDirectory: {
            sharedDirectory: '',
            databasePath: '',
        },
    })),
    getDuoLayoutState: jest.fn(() => defaultDuoLayoutState),
    updateDuoSideTabBar: jest.fn(),
    getWindowDimensions: jest.fn(() => ({width: 426, height: 952})),
    isRunningInSplitView: jest.fn(() => ({isSplit: false, isTablet: false})),
    getHasRegisteredLoad: jest.fn(() => ({hasRegisteredLoad: false})),
    setHasRegisteredLoad: jest.fn(),
    addListener: jest.fn(),
    removeListeners: jest.fn(),
};

export default RNUtilsMock;
