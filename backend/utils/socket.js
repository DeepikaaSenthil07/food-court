let io;
export const setIO = (instance) => { io = instance; };
// Round-trip through JSON so ObjectIds/Dates become plain strings
const plain = (d) => JSON.parse(JSON.stringify(d));
export const emitToCollege = (cid, ev, data) => io?.to(`college:${cid}`).emit(ev, plain(data));
export const emitToStaff = (cid, ev, data) => io?.to(`staff:${cid}`).emit(ev, plain(data));
export const emitToUser = (uid, ev, data) => io?.to(`user:${uid}`).emit(ev, plain(data));
