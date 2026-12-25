// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React, {useCallback} from 'react';
import {TouchableHighlight, View} from 'react-native';

import CompassIcon from '@components/compass_icon';
import FormattedText from '@components/formatted_text';
import {Screens} from '@constants';
import {useTheme} from '@context/theme';
import {usePreventDoubleTap} from '@hooks/utils';
import {navigateToScreen} from '@screens/navigation';
import {changeOpacity, makeStyleSheetFromTheme} from '@utils/theme';
import {typography} from '@utils/typography';

const getStyleSheet = makeStyleSheetFromTheme((theme: Theme) => ({
    container: {
        justifyContent: 'center',
        flex: 1,
        flexShrink: 1,
        minWidth: 0,
        backgroundColor: changeOpacity(theme.sidebarText, 0.12),
        borderRadius: 8,
        paddingHorizontal: 8,
        paddingVertical: 8,
        marginVertical: 12,
        height: 40,
        overflow: 'hidden',
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
        minWidth: 0,
    },
    icon: {
        width: 24,
        fontSize: 24,
        color: changeOpacity(theme.sidebarText, 0.72),
        flexShrink: 0,
    },
    input: {
        color: changeOpacity(theme.sidebarText, 0.72),
        marginLeft: 5,
        flex: 1,
        minWidth: 0,
        ...typography('Body', 200),
    },
}));

const SearchField = () => {
    const theme = useTheme();
    const styles = getStyleSheet(theme);

    const onPress = usePreventDoubleTap(useCallback(() => {
        navigateToScreen(Screens.FIND_CHANNELS, {theme});
    }, [theme]));

    return (
        <TouchableHighlight
            style={styles.container}
            onPress={onPress}
            underlayColor={changeOpacity(theme.sidebarText, 0.32)}
            testID='channel_list_subheader.search_field.button'
        >
            <View style={styles.row}>
                <CompassIcon
                    name='magnify'
                    style={styles.icon}
                />
                <FormattedText
                    defaultMessage='Find channels...'
                    id='channel_list.find_channels'
                    numberOfLines={1}
                    ellipsizeMode='tail'
                    style={styles.input}
                />
            </View>
        </TouchableHighlight>
    );
};

export default SearchField;
