// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import RNUtils from '@mattermost/rnutils';
import {NativeEventEmitter} from 'react-native';

let utilsEmitter = new NativeEventEmitter(RNUtils);

export function getRnUtilsEmitter(): NativeEventEmitter {
    return utilsEmitter;
}

export function testSetRnUtilsEmitter(emitter: NativeEventEmitter): void {
    utilsEmitter = emitter;
}
