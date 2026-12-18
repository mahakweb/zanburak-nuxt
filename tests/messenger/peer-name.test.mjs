import { test } from 'node:test';
import assert from 'node:assert/strict';

import { peerDisplayName } from '../../app/utils/messengerPeerName.js';

test('peerDisplayName uses server partner.contact_name immediately before contacts list loads', () => {
  const peer = {
    id: 42,
    first_name: 'علی',
    last_name: 'رضایی',
    contact_name: 'علیرضا همکار',
  };

  // Before contacts list is fetched, local contactName is undefined -> must show saved contact_name immediately
  assert.equal(peerDisplayName(peer, undefined, 'کاربر'), 'علیرضا همکار');

  // Once contacts list updates locally, local contactName overrides
  assert.equal(peerDisplayName(peer, 'علیرضا جدید', 'کاربر'), 'علیرضا جدید');

  // Without saved contact_name, falls back to real name
  assert.equal(peerDisplayName({ id: 43, first_name: 'سارا', last_name: 'محمدی' }, undefined, 'کاربر'), 'سارا محمدی');
});
