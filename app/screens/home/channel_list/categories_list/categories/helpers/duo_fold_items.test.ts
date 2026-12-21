// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {DMS_CATEGORY} from '@constants/categories';

import {filterFlattenedItemsForDuoFold} from './duo_fold_items';

import type {FlattenedItem} from './flatten_categories';

describe('filterFlattenedItemsForDuoFold', () => {
    const items: FlattenedItem[] = [
        {type: 'header', category: {id: '1'} as never, categoryType: 'channels'},
        {type: 'channel', channel: {id: 'c1'} as never, categoryType: 'channels'},
        {type: 'header', category: {id: '2'} as never, categoryType: DMS_CATEGORY},
        {type: 'channel', channel: {id: 'd1'} as never, categoryType: DMS_CATEGORY},
    ];

    it('should keep all items in the default section', () => {
        expect(filterFlattenedItemsForDuoFold(items, 'all')).toHaveLength(4);
    });

    it('should place public channels above the fold section', () => {
        const above = filterFlattenedItemsForDuoFold(items, 'channels');
        expect(above).toHaveLength(2);
        expect(above.every((item) => item.categoryType !== DMS_CATEGORY)).toBe(true);
    });

    it('should place direct messages below the fold section', () => {
        const below = filterFlattenedItemsForDuoFold(items, 'directMessages');
        expect(below).toHaveLength(2);
        expect(below[0]?.categoryType).toBe(DMS_CATEGORY);
    });
});