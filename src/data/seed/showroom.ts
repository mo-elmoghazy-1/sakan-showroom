import type { ShowroomConfig } from '../types';

// The showroom as data: one real photograph per room, product hotspots and doorways placed in
// percent of the photo. Edit everything from Admin > Showroom; nothing here is hard-coded in UI.
//
// SAMPLE PHOTOS: freely licensed pictures from Unsplash (Unsplash License), used only to show the
// concept until the showroom's own photos arrive. Each scene keeps its source in `credit`.

const U = (id: string) => `Unsplash · unsplash.com/photos/${id} · Unsplash License`;

export const SHOWROOM: ShowroomConfig = {
  kind: 'photo',
  version: 1,
  startScene: 'lounge',
  rooms: [
    { id: 'lounge', order: 1, name: { ar: 'صالون المكتبة', en: 'Library Lounge' }, mood: { ar: 'ترابيزات بتكمل القعدة', en: 'Tables that complete the room' } },
    { id: 'living', order: 2, name: { ar: 'الليفينج', en: 'Living Room' }, mood: { ar: 'مساحة تقعد فيها وتنسى الوقت', en: 'A room to sit in and lose track of time' } },
    { id: 'dining', order: 3, name: { ar: 'السفرة', en: 'Dining Room' }, mood: { ar: 'كراسي للّمة العيلة', en: 'Chairs for family evenings' } },
    { id: 'office', order: 4, name: { ar: 'المكتب', en: 'Office' }, mood: { ar: 'كراسي مريحة لساعات الشغل', en: 'Comfortable chairs for long hours' } },
  ],
  // Hotspots open the showroom's own product closest to the piece in each sample room photo.
  scenes: [
    {
      id: 'lounge', room: 'lounge', image: 'photos/scene-lounge.webp', credit: U('wWdPUbK1Qd0'), focus: { x: 50, y: 60 },
      hotspots: [
        { id: 'h-lounge-1', productId: 'r17', x: 52, y: 84 },
        { id: 'h-lounge-2', productId: 'r18', x: 50, y: 46 },
      ],
      links: [{ id: 'l-lounge-living', to: 'living', x: 70, y: 40 }],
    },
    {
      id: 'living', room: 'living', image: 'photos/scene-living.webp', credit: U('yxO8YG082v8'), focus: { x: 62, y: 60 },
      hotspots: [
        { id: 'h-living-1', productId: 'r19', x: 86, y: 83 },
        { id: 'h-living-2', productId: 'r16', x: 55, y: 71 },
      ],
      links: [{ id: 'l-living-lounge', to: 'lounge', x: 13, y: 45 }, { id: 'l-living-dining', to: 'dining', x: 48, y: 42 }],
    },
    {
      id: 'dining', room: 'dining', image: 'photos/scene-dining.webp', credit: U('ycfQwGfN5h4'), focus: { x: 52, y: 60 },
      hotspots: [
        { id: 'h-dining-1', productId: 'r07', x: 55, y: 67 },
        { id: 'h-dining-2', productId: 'r01', x: 26, y: 66 },
        { id: 'h-dining-3', productId: 'r03', x: 72, y: 66 },
      ],
      links: [{ id: 'l-dining-living', to: 'living', x: 13, y: 45 }, { id: 'l-dining-office', to: 'office', x: 87, y: 62 }],
    },
    {
      id: 'office', room: 'office', image: 'photos/scene-office.webp', credit: U('N-nT0x1N3qo'), focus: { x: 55, y: 60 },
      hotspots: [
        { id: 'h-off-1', productId: 'r08', x: 50, y: 42 },
        { id: 'h-off-2', productId: 'r10', x: 72, y: 63 },
        { id: 'h-off-3', productId: 'r11', x: 31, y: 61 },
      ],
      links: [{ id: 'l-off-dining', to: 'dining', x: 13, y: 52 }, { id: 'l-off-lounge', to: 'lounge', x: 86, y: 30 }],
    },
  ],
};
