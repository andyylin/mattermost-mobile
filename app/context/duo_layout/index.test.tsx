// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {type DuoLayoutState} from '@mattermost/rnutils';
import {act, renderHook} from '@testing-library/react-native';
import React from 'react';
import {type NativeEventEmitter} from 'react-native';

import {testSetRnUtilsEmitter} from '@utils/rnutils_emitter';

import DuoLayoutProvider, {useDuoLayoutContext} from './index';

jest.mock('react-native/Libraries/Utilities/Platform', () => ({
    OS: 'ios',
    select: jest.fn((obj) => obj.ios),
}));

jest.mock('react-native', () => {
    const actual = jest.requireActual('react-native');
    return {
        ...actual,
        Dimensions: {
            addEventListener: jest.fn(() => ({remove: jest.fn()})),
        },
    };
});

const occlusionRegionA = {
    x: 12,
    y: 8,
    width: 40,
    height: 20,
    isActive: true,
};

const occlusionRegionB = {
    x: 380,
    y: 0,
    width: 84,
    height: 174,
    isActive: true,
};

const basePose: DuoLayoutState = {
    width: 669,
    height: 951,
    horizontalSizeClass: 'regular',
    verticalSizeClass: 'regular',
    hasDivisionCapability: true,
    division: null,
    safeAreaInsets: {top: 59, left: 0, bottom: 34, right: 0},
    occlusionRegions: [occlusionRegionA, occlusionRegionB],
    verticalBarEdge: 'unspecified',
};

function createDuoLayoutEmitter() {
    let duoHandler: ((payload: DuoLayoutState) => void) | undefined;
    const emitter = {
        addListener: jest.fn((eventName: string, handler: (payload: unknown) => void) => {
            if (eventName === 'DuoLayoutChanged') {
                duoHandler = handler as (payload: DuoLayoutState) => void;
            }
            return {remove: jest.fn()};
        }),
    } as unknown as NativeEventEmitter;

    return {
        emitter,
        emitDuoLayout(payload: DuoLayoutState) {
            duoHandler?.(payload);
        },
    };
}

jest.mock('@mattermost/rnutils', () => {
    const fixture = {
        width: 669,
        height: 951,
        horizontalSizeClass: 'regular',
        verticalSizeClass: 'regular',
        hasDivisionCapability: true,
        division: null,
        safeAreaInsets: {top: 59, left: 0, bottom: 34, right: 0},
        occlusionRegions: [{
            x: 12,
            y: 8,
            width: 40,
            height: 20,
            isActive: true,
        }, {
            x: 380,
            y: 0,
            width: 84,
            height: 174,
            isActive: true,
        }],
        verticalBarEdge: 'unspecified',
    };
    return {
        __esModule: true,
        default: {
            getDuoLayoutState: jest.fn(() => fixture),
        },
        getDuoLayoutState: jest.fn(() => fixture),
    };
});

describe('duo layout equality', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('should ignore repeated DuoLayoutChanged payloads for the same pose', () => {
        const {emitter, emitDuoLayout} = createDuoLayoutEmitter();
        testSetRnUtilsEmitter(emitter);

        let consumerRenders = 0;
        const {result} = renderHook(() => {
            consumerRenders += 1;
            return useDuoLayoutContext();
        }, {
            wrapper: ({children}) => React.createElement(DuoLayoutProvider, null, children),
        });

        const initialState = result.current.state;

        act(() => {
            for (let index = 0; index < 30; index += 1) {
                emitDuoLayout({
                    ...basePose,
                    width: basePose.width + ((index % 4) * 0.1),
                    height: basePose.height + ((index % 5) * 0.08),
                    occlusionRegions: (index % 2 === 0) ?
                        [occlusionRegionB, occlusionRegionA] :
                        [occlusionRegionA, occlusionRegionB],
                });
            }
        });

        expect(result.current.state).toBe(initialState);
        expect(consumerRenders).toBe(1);
    });
});
