// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {DMS_CATEGORY} from '@constants/categories';

import {filterFlattenedItemsForDuoFold} from './duo_fold_items';

import type {FlattenedItem} from './flatten_categories';
import type CategoryModel from '@typings/database/models/servers/category';
import type ChannelModel from '@typings/database/models/servers/channel';

describe('filterFlattenedItemsForDuoFold', () => {
    const items: FlattenedItem[] = [
        {
            type: 'header',
            categoryId: '1',
            category: {id: '1', type: 'channels'} as CategoryModel,
        },
        {
            type: 'channel',
            categoryId: '1',
            categoryType: 'channels',
            channelId: 'c1',
            channel: {id: 'c1'} as ChannelModel,
        },
        {
            type: 'header',
            categoryId: '2',
            category: {id: '2', type: DMS_CATEGORY} as CategoryModel,
        },
        {
            type: 'channel',
            categoryId: '2',
            categoryType: DMS_CATEGORY,
            channelId: 'd1',
            channel: {id: 'd1'} as ChannelModel,
        },
    ];

    it('should keep all items in the default section', () => {
        expect(filterFlattenedItemsForDuoFold(items, 'all')).toHaveLength(4);
    });

    it('should place public channels above the fold section', () => {
        const above = filterFlattenedItemsForDuoFold(items, 'channels');
        expect(above).toHaveLength(2);
        expect(above.every((item) => !(item.type === 'header' && item.category.type === DMS_CATEGORY))).toBe(true);
    });

    it('should place direct messages below the fold section', () => {
        const below = filterFlattenedItemsForDuoFold(items, 'directMessages');
        expect(below).toHaveLength(2);
        expect(below[0]?.type === 'header' && below[0].category.type).toBe(DMS_CATEGORY);
    });
});
