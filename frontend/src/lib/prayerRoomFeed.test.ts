import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterByTheme,
  togglePrayer,
  removePost,
  reportDialogReducer,
  initialReportDialogState,
} from './prayerRoomFeed.ts';
import { prayerRoomMockPosts } from '../services/prayerRoomMock.ts';

test('prayer toggle adds a prayer and undoes it', () => {
  const post = prayerRoomMockPosts[0];
  assert.equal(post.prayedByMe, false);
  assert.equal(post.count, 18);

  const prayed = togglePrayer(post);
  assert.equal(prayed.prayedByMe, true);
  assert.equal(prayed.count, 19);

  const undone = togglePrayer(prayed);
  assert.equal(undone.prayedByMe, false);
  assert.equal(undone.count, 18);
});

test('prayer toggle on already-prayed post decrements the count', () => {
  const post = prayerRoomMockPosts[1];
  assert.equal(post.prayedByMe, true);
  assert.equal(post.count, 53);

  const undone = togglePrayer(post);
  assert.equal(undone.prayedByMe, false);
  assert.equal(undone.count, 52);

  const redone = togglePrayer(undone);
  assert.equal(redone.prayedByMe, true);
  assert.equal(redone.count, 53);
});

test('theme filter narrows the feed and yields an empty state for unmatched themes', () => {
  const posts = prayerRoomMockPosts.slice();

  assert.equal(filterByTheme(posts, 'all').length, 2);
  assert.equal(filterByTheme(posts, 'anxiety').length, 1);
  assert.equal(filterByTheme(posts, 'health').length, 1);
  assert.equal(filterByTheme(posts, 'grief').length, 0);
  assert.equal(filterByTheme(posts, 'finances').length, 0);

  const anxietyPost = filterByTheme(posts, 'anxiety')[0];
  assert.equal(anxietyPost.id, 'pr_1');
});

test('hide removes a card from the feed', () => {
  const posts = prayerRoomMockPosts.slice();
  assert.equal(posts.length, 2);

  const after = removePost(posts, 'pr_1');
  assert.equal(after.length, 1);
  assert.equal(after[0].id, 'pr_2');

  const again = removePost(after, 'pr_2');
  assert.equal(again.length, 0);
});

test('report dialog opens, closes, and submits', () => {
  let state = initialReportDialogState;
  assert.equal(state.open, false);
  assert.equal(state.submitted, false);

  state = reportDialogReducer(state, { type: 'OPEN', postId: 'pr_1' });
  assert.equal(state.open, true);
  assert.equal(state.postId, 'pr_1');
  assert.equal(state.reason, '');

  state = reportDialogReducer(state, { type: 'SET_REASON', reason: 'spam' });
  assert.equal(state.reason, 'spam');

  state = reportDialogReducer(state, { type: 'SET_NOTE', note: 'Some context' });
  assert.equal(state.note, 'Some context');

  state = reportDialogReducer(state, { type: 'SUBMIT' });
  assert.equal(state.open, false);
  assert.equal(state.submitted, true);

  state = reportDialogReducer(state, { type: 'CLOSE' });
  assert.equal(state.open, false);
  assert.equal(state.submitted, false);
  assert.equal(state.postId, null);
});
