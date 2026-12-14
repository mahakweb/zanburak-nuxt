import test from 'node:test';
import assert from 'node:assert/strict';

import {
  defaultAutoDownload,
  normalizeAutoDownload,
  isAutoDownloadEnabled,
  chatTypeToDownloadContext,
  mediaTypeToDownloadKey,
} from '../../app/views/components/messenger/autoDownloadSettings.js';

test('auto-download defaults to all off across private, groups, channels', () => {
  const d = defaultAutoDownload();
  for (const chatType of ['private', 'group', 'channel', 'saved']) {
    for (const mediaType of ['photo', 'video', 'file', 'voice', 'audio']) {
      assert.equal(isAutoDownloadEnabled({ auto_download: d }, chatType, mediaType), false);
    }
  }
});

test('isAutoDownloadEnabled isolates private, group, and channel contexts', () => {
  const settings = {
    auto_download: normalizeAutoDownload({
      private: { photos: true, voice: true },
      groups: { videos: true },
      channels: { files: true, audio: true },
    }),
  };

  assert.equal(chatTypeToDownloadContext('private'), 'private');
  assert.equal(chatTypeToDownloadContext('group'), 'groups');
  assert.equal(chatTypeToDownloadContext('channel'), 'channels');

  assert.equal(isAutoDownloadEnabled(settings, 'private', 'photo'), true);
  assert.equal(isAutoDownloadEnabled(settings, 'private', 'voice'), true);
  assert.equal(isAutoDownloadEnabled(settings, 'private', 'video'), false);

  assert.equal(isAutoDownloadEnabled(settings, 'group', 'video'), true);
  assert.equal(isAutoDownloadEnabled(settings, 'group', 'photo'), false);

  assert.equal(isAutoDownloadEnabled(settings, 'channel', 'file'), true);
  assert.equal(isAutoDownloadEnabled(settings, 'channel', 'audio'), true);
  assert.equal(isAutoDownloadEnabled(settings, 'channel', 'photo'), false);
});

test('mediaTypeToDownloadKey maps supported media types and ignores text', () => {
  assert.equal(mediaTypeToDownloadKey('photo'), 'photos');
  assert.equal(mediaTypeToDownloadKey('video'), 'videos');
  assert.equal(mediaTypeToDownloadKey('file'), 'files');
  assert.equal(mediaTypeToDownloadKey('voice'), 'voice');
  assert.equal(mediaTypeToDownloadKey('audio'), 'audio');
  assert.equal(mediaTypeToDownloadKey('text'), null);
});
