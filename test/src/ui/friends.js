/* The friends page, and the button under your name that says how many of them are there */
import { $, el } from '../core/dom.js';
import { P, running } from '../core/state.js';
import { BUILD } from '../core/version.js';
import { joinRoom } from '../net/connection.js';
import { addFriend, asking, bootFriends, dropFriend, friendCode, friendList, pretty, wantCode } from '../net/friends.js';
import { page } from './lobby.js';
import { goTo } from './session.js';

const NAMES = { live: 'Live', test: 'Test' };
const say = t => ($('friendsay').textContent = t);
const where = s =>
  s.w === 'menu'
    ? 'In the menu'
    : s.w === 'lobby'
      ? 'In a lobby, ' + s.k + ' of ' + P.length
      : 'Playing, ' + (s.o ? 'round ' + s.o + ', ' : '') + s.k + ' of ' + P.length;
function button(text, to, f, cls) {
  const b = el('button', text, to, cls);
  b.type = 'button';
  b.onclick = f;
  return b;
}
function row(q, box) {
  const li = el('li', null, box, q.s ? 'on' : ''),
    who = el('div', null, li);
  el('b', q.n, who);
  el('span', q.s ? where(q.s) : q.ok ? 'Offline' : 'Waiting until they add you too', who);
  if (q.s) el('em', NAMES[q.s.b], li, q.s.b).title = 'Version ' + q.s.v;
  if (q.s && q.s.r && q.s.k < P.length && page === 'front')
    button(
      q.s.b === BUILD ? 'Join' : 'Switch to ' + NAMES[q.s.b] + ' and join',
      li,
      () => {
        if (q.s.b === BUILD) {
          showFriends(false);
          return joinRoom(q.s.r);
        }
        goTo(BUILD === 'test' ? '../' : './test/', { join: q.s.r });
      },
      'go',
    );
  const x = button(
    'Remove',
    li,
    () => {
      if (x.sure) return dropFriend(q.c);
      x.sure = true;
      x.textContent = 'Sure?';
    },
    'drop',
  );
}
let drawn = '';
function draw() {
  const l = friendList(),
    on = l.filter(q => q.s).length,
    asks = asking();
  $('friendbtn').hidden = running;
  $('friendnum').textContent = asks.length
    ? asks.length + (asks.length > 1 ? ' requests' : ' request')
    : on
      ? on + ' online'
      : l.length
        ? 'Nobody online'
        : 'Add a friend';
  $('friendbtn').classList.toggle('some', on > 0 || asks.length > 0);
  if ($('friends').hidden) return;
  const now = JSON.stringify([l, asks, page, friendCode()]);
  if (now === drawn) return;
  drawn = now;
  $('mycode').textContent = pretty(friendCode());
  const a = $('asklist'),
    b = $('friendlist');
  a.textContent = b.textContent = '';
  for (const q of asks) {
    const li = el('li', null, a, 'ask'),
      who = el('div', null, li);
    el('b', q.n, who);
    el('span', 'Wants to be friends', who);
    button('Accept', li, () => say(addFriend(q.c, q.n)), 'go');
    button('No', li, () => dropFriend(q.c), 'drop');
  }
  for (const q of l) row(q, b);
  if (!l.length)
    el(
      'p',
      'Nobody yet. Send your code to a friend, or type theirs above. Once both of you have added the other, you see when they are on.',
      b,
    );
}
export function showFriends(on) {
  if (on) wantCode();
  $('friends').hidden = !on;
  $('main').hidden = on;
  drawn = '';
  say('');
  draw();
}
export function bootFriendPage() {
  $('friendbtn').onclick = () => showFriends(true);
  $('friendsdone').onclick = () => showFriends(false);
  $('copycode').onclick = async () => {
    try {
      await navigator.clipboard.writeText(pretty(friendCode()));
      say('Copied. Send it to your friend.');
    } catch (e) {
      say('Could not copy it. Your code is ' + pretty(friendCode()));
    }
  };
  const add = () => {
    const t = addFriend($('addcode').value);
    if (!t) $('addcode').value = '';
    say(t || 'Added. They have to add you too, or accept you on their own friends page.');
  };
  $('addgo').onclick = add;
  $('addcode').onkeydown = e => e.key === 'Enter' && add();
  bootFriends(draw);
}
