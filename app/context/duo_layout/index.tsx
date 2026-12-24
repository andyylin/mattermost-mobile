// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import RNUtils, {type DuoLayoutState} from '@mattermost/rnutils';
import React, {createContext, useContext, useEffect, useMemo, useState} from 'react';
import {Dimensions, NativeEventEmitter, Platform} from 'react-native';

import {duoLayoutStatesEqual, normalizeDuoLayoutState, resolveDuoLayoutMode, type DuoLayoutMode as DuoLayoutModeType} from '@utils/duo_layout';

type DuoLayoutContextValue = {
    state: DuoLayoutState;
    mode: DuoLayoutModeType;
};

const utilsEmitter = new NativeEventEmitter(RNUtils);

let cachedState = normalizeDuoLayoutState(
    Platform.OS === 'ios' ? RNUtils.getDuoLayoutState() : RNUtils.getDuoLayoutState(),
);

export const DuoLayoutContext = createContext<DuoLayoutContextValue>({
    state: cachedState,
    mode: resolveDuoLayoutMode(cachedState),
});

type Props = {
    children: React.ReactNode;
};

const DuoLayoutProvider = ({children}: Props) => {
    const [state, setState] = useState(cachedState);

    useEffect(() => {
        const applyLayout = (payload: DuoLayoutState) => {
            const normalized = normalizeDuoLayoutState(payload);

            // Compare against this provider's rendered state. A module cache can
            // already hold the new pose after another subscriber ran, and treating
            // that cache as current would leave the screen on the previous layout.
            setState((current) => {
                if (duoLayoutStatesEqual(current, normalized)) {
                    return current;
                }
                cachedState = normalized;
                return normalized;
            });
        };

        const listener = utilsEmitter.addListener('DuoLayoutChanged', applyLayout);
        const dimensions = Dimensions.addEventListener('change', () => {
            if (Platform.OS !== 'ios') {
                return;
            }
            applyLayout(RNUtils.getDuoLayoutState());
        });

        return () => {
            listener.remove();
            dimensions.remove();
        };
    }, []);

    const value = useMemo(() => ({
        state,
        mode: resolveDuoLayoutMode(state),
    }), [state]);

    return (
        <DuoLayoutContext.Provider value={value}>
            {children}
        </DuoLayoutContext.Provider>
    );
};

export function useDuoLayoutContext() {
    return useContext(DuoLayoutContext);
}

export default DuoLayoutProvider;
