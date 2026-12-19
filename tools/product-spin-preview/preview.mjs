import { mountProductSpins } from './product-spin.mjs';
const count = 36;
const mockFrames = Array.from({length:count}, (_,i) => '/photos/extra-360/test-object/frame-' + String(i).padStart(2,'0') + '.webp');
function demoFrame(path) {
  const num = Number(path.match(/(\d+)\.webp$/)?.[1]);
  const a = num / count * Math.PI*2;
  const front = Math.max(9,Math.abs(Math.cos(a))*220);
  const side = Math.max(9,Math.abs(Math.sin(a))*101);
  const w = front + side;
  const x = (720-w)/2;
  const reversed = Math.cos(a) < 0;
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="480" viewBox="0 0 720 480">' +
  '<rect width="720" height="480" fill="#f3efe3"/><ellipse cx="360" cy="372" rx="114" ry="15" fill="#d7d1bd"/>' +
  '<rect x="'+x+'" y="134" width="'+w+'" height="214" rx="6" fill="#314931"/>' +
  '<rect x="'+(Math.sin(a)<0?x:x+side)+'" y="134" width="'+front+'" height="214" fill="'+(reversed?"#8b7757":"#5a7657")+'"/>' +
  '<text x="360" y="431" font-family="system-ui,sans-serif" text-anchor="middle" fill="#566052" font-size="16">ТЕСТ · '+Math.round(num*360/count)+'°</text></svg>';
  return Promise.resolve('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg));
}
mountProductSpins(document, {
  loadManifest: async () => ({inventoryVerified:true,product:'test-object',frames:mockFrames}),
  loadImage: demoFrame
});
