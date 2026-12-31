/* One way to send a message to the other side */
import { conn } from '../core/state.js';

export const send = o => {
  if (conn && conn.open) conn.send(o);
};
