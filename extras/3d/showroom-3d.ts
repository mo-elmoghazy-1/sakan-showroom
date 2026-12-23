import type { ShowroomConfig } from '../types';

// The apartment as data. Units are metres, y is up, eye height is set by `pos[1]`.
// Floor plan (top view, north = -z):
//
//   z=-10 ┌────────── LIVING ──────────┬──── DINING ────┐   glass wall to the city
//         │                            ┊ slats           │
//   z=-2  ├──arch──────────────────────┴──────arch───────┤
//         │                 HALLWAY                       door (entrance, x=9)
//   z=1   ├──door──────────────┬──────────────door───────┤
//         │      BEDROOM       │        OFFICE            │
//   z=8   └────window──────────┴────────window───────────┘
//        x=-8                 x=1                        x=9

const E = 1.62; // eye height

export const SHOWROOM: ShowroomConfig = {
  version: 1,
  startNode: 'liv-entry',
  rooms: [
    { id: 'living', order: 1, name: { ar: 'الليفينج', en: 'Living Room' }, mood: { ar: 'مساحة تقعد فيها وتنسى الوقت', en: 'A room to sit in and lose track of time' }, bounds: { x: [-8, 2], z: [-10, -2] }, floor: 'walnut', wall: 'plaster', ceilingLight: 'cove', accent: '#ffb878' },
    { id: 'dining', order: 2, name: { ar: 'السفرة', en: 'Dining Room' }, mood: { ar: 'لمّة على ضوء دافي', en: 'Gathering in warm light' }, bounds: { x: [2, 9], z: [-10, -2] }, floor: 'walnut', wall: 'plaster', ceilingLight: 'pendant', accent: '#ffc58f' },
    { id: 'hallway', order: 5, name: { ar: 'المدخل والطرقة', en: 'Entrance & Hallway' }, mood: { ar: 'أول انطباع، وطريق لكل أوضة', en: 'First impression, and the way to every room' }, bounds: { x: [-8, 9], z: [-2, 1] }, floor: 'stone', wall: 'walnut', ceilingLight: 'spots', accent: '#ffd2a6' },
    { id: 'bedroom', order: 3, name: { ar: 'أوضة النوم الرئيسية', en: 'Master Bedroom' }, mood: { ar: 'هدوء وخامات طبيعية', en: 'Stillness in natural materials' }, bounds: { x: [-8, 1], z: [1, 8] }, floor: 'oak', wall: 'plaster', ceilingLight: 'cove', accent: '#ffb26e' },
    { id: 'office', order: 4, name: { ar: 'المكتب', en: 'Home Office' }, mood: { ar: 'تركيز في مساحة هادية', en: 'Focus in a quiet space' }, bounds: { x: [1, 9], z: [1, 8] }, floor: 'walnut', wall: 'walnut', ceilingLight: 'spots', accent: '#ffd0a0' },
  ],
  walls: [
    { id: 'n', a: [-8, -10], b: [9, -10], exterior: true, openings: [{ from: 0.7, to: 9.3, kind: 'window' }, { from: 10.9, to: 16.4, kind: 'window' }] },
    { id: 'w1', a: [-8, -10], b: [-8, -2], finish: 'stone' },
    { id: 'e1', a: [9, -10], b: [9, -2] },
    { id: 's1', a: [-8, -2], b: [9, -2], openings: [{ from: 4.5, to: 6.7, kind: 'arch' }, { from: 12.5, to: 14.7, kind: 'arch' }] },
    { id: 'w2', a: [-8, -2], b: [-8, 1], finish: 'walnut' },
    { id: 'e2', a: [9, -2], b: [9, 1], finish: 'walnut', openings: [{ from: 0.85, to: 2.15, kind: 'door' }] },
    { id: 's2', a: [-8, 1], b: [9, 1], finish: 'walnut', openings: [{ from: 3.35, to: 4.65, kind: 'door' }, { from: 12.85, to: 14.15, kind: 'door' }] },
    { id: 'w3', a: [-8, 1], b: [-8, 8], finish: 'walnut' },
    { id: 'mid', a: [1, 1], b: [1, 8] },
    { id: 'e3', a: [9, 1], b: [9, 8] },
    { id: 's3', a: [-8, 8], b: [9, 8], exterior: true, openings: [{ from: 2, to: 7, kind: 'window' }, { from: 11, to: 16, kind: 'window' }] },
  ],
  nodes: [
    { id: 'liv-entry', room: 'living', pos: [-2.2, E, -2.9], look: [-3.7, 0.85, -7.4], label: { ar: 'مدخل الليفينج', en: 'Living room' } },
    { id: 'liv-window', room: 'living', pos: [-6.7, E, -9.05], look: [-1.5, 0.9, -4.6], label: { ar: 'جنب الشباك', en: 'By the window' } },
    { id: 'liv-lounge', room: 'living', pos: [0.7, E, -5.2], look: [-4.6, 0.85, -6.7], label: { ar: 'ركن القعدة', en: 'Lounge view' } },
    { id: 'din-entry', room: 'dining', pos: [5.6, E, -2.85], look: [5.6, 0.85, -7.0], label: { ar: 'السفرة', en: 'Dining room' } },
    { id: 'din-window', room: 'dining', pos: [7.7, E, -9.1], look: [3.6, 0.9, -4.4], label: { ar: 'ركن السفرة', en: 'Dining corner' } },
    { id: 'hall-living', room: 'hallway', pos: [-2.4, E, -0.45], look: [8.5, 1.35, -0.45], label: { ar: 'الطرقة', en: 'Hallway' } },
    { id: 'hall-mid', room: 'hallway', pos: [1.5, E, -0.45], look: [9, 1.3, -0.4], label: { ar: 'نص الطرقة', en: 'Gallery' } },
    { id: 'hall-entrance', room: 'hallway', pos: [5.9, E, 0.35], look: [7.9, 1.15, -1.85], label: { ar: 'المدخل', en: 'Entrance' } },
    { id: 'bed-entry', room: 'bedroom', pos: [-3.9, E, 2.35], look: [-7.0, 0.75, 4.6], label: { ar: 'أوضة النوم', en: 'Bedroom' } },
    { id: 'bed-corner', room: 'bedroom', pos: [-1.0, E, 7.1], look: [-6.4, 0.8, 3.8], label: { ar: 'ركن الأوضة', en: 'Bedroom corner' } },
    { id: 'off-entry', room: 'office', pos: [5.5, E, 2.35], look: [5.1, 0.85, 5.7], label: { ar: 'المكتب', en: 'Office' } },
    { id: 'off-window', room: 'office', pos: [7.9, E, 7.15], look: [2.6, 0.85, 3.8], label: { ar: 'جنب الشباك', en: 'By the window' } },
  ],
  links: [
    { from: 'liv-entry', to: 'liv-window', via: [[-5.9, E, -5.5]] },
    { from: 'liv-entry', to: 'liv-lounge' },
    { from: 'liv-window', to: 'liv-lounge', via: [[-1.0, E, -9.0]] },
    { from: 'liv-lounge', to: 'din-entry' },
    { from: 'liv-lounge', to: 'din-window', via: [[2.6, E, -5.6]] },
    { from: 'din-entry', to: 'din-window' },
    { from: 'liv-entry', to: 'hall-living', via: [[-2.4, E, -2.0]] },
    { from: 'din-entry', to: 'hall-entrance', via: [[5.6, E, -2.0], [5.8, E, -0.6]] },
    { from: 'hall-living', to: 'hall-mid' },
    { from: 'hall-mid', to: 'hall-entrance' },
    { from: 'hall-living', to: 'bed-entry', via: [[-4.0, E, 0.1], [-4.0, E, 1.0]] },
    { from: 'bed-entry', to: 'bed-corner' },
    { from: 'hall-entrance', to: 'off-entry', via: [[5.5, E, 1.0]] },
    { from: 'hall-mid', to: 'off-entry', via: [[5.2, E, 0.0], [5.5, E, 1.0]] },
    { from: 'off-entry', to: 'off-window' },
  ],
  placements: [
    // Living
    { id: 'rug-liv', productId: 'p05', model: 'rug', room: 'living', pos: [-3.6, 0, -6.2], rotY: 0, colorId: 'oat', approach: { pos: [-1.2, 1.9, -3.9], look: [-3.6, 0, -6.4] } },
    { id: 'sofa', productId: 'p01', model: 'sofa-modular', room: 'living', pos: [-3.6, 0, -7.55], rotY: 0, colorId: 'ivory' },
    { id: 'chair-l', productId: 'p02', model: 'lounge-chair', room: 'living', pos: [-5.15, 0, -4.75], rotY: 160, colorId: 'cognac' },
    { id: 'chair-r', productId: 'p02', model: 'lounge-chair', room: 'living', pos: [-2.15, 0, -4.75], rotY: 200, colorId: 'cognac' },
    { id: 'coffee', productId: 'p03', model: 'coffee-table', room: 'living', pos: [-3.6, 0, -6.25], rotY: 0, colorId: 'calacatta', approach: { pos: [-2.4, 1.35, -4.35], look: [-3.6, 0.3, -6.3] } },
    { id: 'lamp', productId: 'p04', model: 'floor-lamp', room: 'living', pos: [-6.35, 0, -8.15], rotY: 35, colorId: 'bronze', approach: { pos: [-3.9, 1.5, -5.4], look: [-5.6, 1.3, -7.6] } },
    { id: 'media', productId: 'p06', model: 'media-console', room: 'living', pos: [-7.66, 0, -5.6], rotY: 90, colorId: 'walnut' },
    { id: 'art-liv', model: 'art-large', room: 'living', pos: [-7.9, 1.75, -5.6], rotY: 90 },
    { id: 'plant-liv', model: 'plant', room: 'living', pos: [1.2, 0, -9.3], rotY: 0 },
    { id: 'slats', model: 'slat-screen', room: 'living', pos: [2, 0, -8.15], rotY: 90 },
    // Dining
    { id: 'table', productId: 'p07', model: 'dining-table', room: 'dining', pos: [5.6, 0, -6.4], rotY: 0, colorId: 'walnut' },
    { id: 'ch1', productId: 'p08', model: 'dining-chair', room: 'dining', pos: [4.8, 0, -5.4], rotY: 180, colorId: 'linen', approach: { pos: [4.0, 1.3, -3.9], look: [4.8, 0.5, -5.45] } },
    { id: 'ch2', productId: 'p08', model: 'dining-chair', room: 'dining', pos: [5.6, 0, -5.4], rotY: 180, colorId: 'linen', approach: { pos: [5.2, 1.3, -3.85], look: [5.6, 0.5, -5.45] } },
    { id: 'ch3', productId: 'p08', model: 'dining-chair', room: 'dining', pos: [6.4, 0, -5.4], rotY: 180, colorId: 'linen', approach: { pos: [6.9, 1.3, -3.9], look: [6.4, 0.5, -5.45] } },
    { id: 'ch4', productId: 'p08', model: 'dining-chair', room: 'dining', pos: [4.8, 0, -7.4], rotY: 0, colorId: 'linen', approach: { pos: [3.4, 1.3, -8.6], look: [4.8, 0.5, -7.4] } },
    { id: 'ch5', productId: 'p08', model: 'dining-chair', room: 'dining', pos: [5.6, 0, -7.4], rotY: 0, colorId: 'linen', approach: { pos: [5.6, 1.3, -9.1], look: [5.6, 0.5, -7.4] } },
    { id: 'ch6', productId: 'p08', model: 'dining-chair', room: 'dining', pos: [6.4, 0, -7.4], rotY: 0, colorId: 'linen', approach: { pos: [7.6, 1.3, -8.7], look: [6.4, 0.5, -7.4] } },
    { id: 'pendant', productId: 'p10', model: 'pendant', room: 'dining', pos: [5.6, 2.05, -6.4], rotY: 0, colorId: 'bronze', approach: { pos: [3.9, 1.55, -3.6], look: [5.6, 1.9, -6.4] } },
    { id: 'sideboard', productId: 'p09', model: 'sideboard', room: 'dining', pos: [8.66, 0, -6.4], rotY: -90, colorId: 'walnut' },
    { id: 'art-din', model: 'art-wide', room: 'dining', pos: [8.9, 1.72, -6.4], rotY: -90 },
    { id: 'plant-din', model: 'plant', room: 'dining', pos: [8.4, 0, -9.3], rotY: 40 },
    // Hallway
    { id: 'console', productId: 'p19', model: 'console', room: 'hallway', pos: [7.85, 0, -1.72], rotY: 0, colorId: 'walnut', approach: { pos: [7.0, 1.4, 0.4], look: [7.85, 0.7, -1.8] } },
    { id: 'mirror', productId: 'p20', model: 'mirror', room: 'hallway', pos: [7.85, 1.62, -1.89], rotY: 0, colorId: 'bronze', approach: { pos: [7.2, 1.55, 0.35], look: [7.85, 1.55, -1.89] } },
    { id: 'art-hall-1', model: 'art-tall', room: 'hallway', pos: [-0.6, 1.55, 0.9], rotY: 180 },
    { id: 'art-hall-2', model: 'art-tall', room: 'hallway', pos: [2.6, 1.55, 0.9], rotY: 180 },
    { id: 'bench-hall', model: 'plant', room: 'hallway', pos: [-7.5, 0, -0.5], rotY: 0 },
    // Bedroom
    { id: 'rug-bed', model: 'rug-decor', room: 'bedroom', pos: [-5.9, 0, 4.5], rotY: 90 },
    { id: 'bed', productId: 'p11', model: 'bed', room: 'bedroom', pos: [-6.79, 0, 4.5], rotY: 90, colorId: 'charcoal', approach: { pos: [-3.3, 1.55, 6.3], look: [-6.6, 0.6, 4.4] } },
    { id: 'ns-1', productId: 'p12', model: 'nightstand', room: 'bedroom', pos: [-7.65, 0, 3.05], rotY: 90, colorId: 'walnut', approach: { pos: [-6.2, 1.3, 2.1], look: [-7.65, 0.4, 3.05] } },
    { id: 'ns-2', productId: 'p12', model: 'nightstand', room: 'bedroom', pos: [-7.65, 0, 5.95], rotY: 90, colorId: 'walnut', approach: { pos: [-6.2, 1.3, 6.9], look: [-7.65, 0.4, 5.95] } },
    { id: 'bench', productId: 'p14', model: 'bench', room: 'bedroom', pos: [-5.2, 0, 4.5], rotY: 90, colorId: 'ivory', approach: { pos: [-3.5, 1.25, 3.3], look: [-5.2, 0.35, 4.5] } },
    { id: 'wardrobe', productId: 'p13', model: 'wardrobe', room: 'bedroom', pos: [0.6, 0, 4.4], rotY: -90, colorId: 'walnut', approach: { pos: [-2.6, 1.6, 4.0], look: [0.6, 1.3, 4.4] } },
    { id: 'art-bed', model: 'art-large', room: 'bedroom', pos: [-7.9, 1.95, 4.5], rotY: 90, scale: 0.8 },
    { id: 'plant-bed', model: 'plant', room: 'bedroom', pos: [-0.2, 0, 7.4], rotY: 0 },
    // Office
    { id: 'desk', productId: 'p15', model: 'desk', room: 'office', pos: [5.2, 0, 5.75], rotY: 180, colorId: 'walnut', approach: { pos: [6.6, 1.45, 3.6], look: [5.2, 0.7, 5.75] } },
    { id: 'task', productId: 'p16', model: 'task-chair', room: 'office', pos: [5.2, 0, 6.6], rotY: 180, colorId: 'noir', approach: { pos: [6.9, 1.35, 7.4], look: [5.2, 0.6, 6.6] } },
    { id: 'siena', productId: 'p17', model: 'sofa', room: 'office', pos: [1.6, 0, 4.4], rotY: 90, colorId: 'moss' },
    { id: 'books', productId: 'p18', model: 'bookcase', room: 'office', pos: [8.7, 0, 3.9], rotY: -90, colorId: 'walnut', approach: { pos: [6.1, 1.5, 4.1], look: [8.7, 1.1, 3.9] } },
    { id: 'plant-off', model: 'plant', room: 'office', pos: [8.4, 0, 7.4], rotY: 0 },
  ],
};
