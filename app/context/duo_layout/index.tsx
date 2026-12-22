// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import RNUtils, {type DuoLayoutState} from '@mattermost/rnutils';
import React, {createContext, useContext, useEffect, useMemo, useState} from 'react';
import {NativeEventEmitter, Platform} from 'react-native';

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
        const listener = utilsEmitter.addListener('DuoLayoutChanged', (payload: DuoLayoutState) => {
            const normalized = normalizeDuoLayoutState(payload);
            if (duoLayoutStatesEqual(cachedState, normalized)) {
                return;
            }
            cachedState = normalized;
            setState(normalized);
        });

        return () => listener.remove();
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
