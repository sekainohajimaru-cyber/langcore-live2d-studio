import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { PNG } from 'pngjs';
import {
  assertSourcesExist,
  createAtomicPackWriter,
  extractLayerAlpha,
  loadRequiredPng,
} from '../rigkit/index.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..', '..');

const W = 864;
const H = 1152;
const PACK_ID = 'lunahsin';
const SRC_DIR =
  process.env.LUNAHSIN_SRC_DIR ||
  path.join(REPO_ROOT, 'assets-src', PACK_ID, 'layers');
const TARGET_DIR = path.join(REPO_ROOT, 'public', 'characters', PACK_ID);

const PARTS = [
  { id: 'back_hair', name: 'Back Hair', nameZh: '银紫长后发', group: 'hair', pivotPx: [432.0, 230.0], meshCols: 16, meshRows: 14 },
  { id: 'arm_R', name: 'Right Arm & Fur Sleeve', nameZh: '右臂与红金毛绒广袖', group: 'body', pivotPx: [298.0, 540.0], meshCols: 10, meshRows: 14 },
  { id: 'arm_L', name: 'Left Arm & Fur Sleeve', nameZh: '左臂与红金毛绒广袖', group: 'body', pivotPx: [566.0, 540.0], meshCols: 10, meshRows: 14 },
  { id: 'body_inner', name: 'Body, Extended Neck & Stockings', nameZh: '躯干、延伸颈与蕾丝丝袜', group: 'body', pivotPx: [432.0, 412.0], meshCols: 16, meshRows: 36 },
  { id: 'neck_shadow', name: 'Jaw Cast Shadow', nameZh: '下颌投影', group: 'body', pivotPx: [432.0, 376.0], meshCols: 6, meshRows: 4, clipBy: 'body_inner' },
  { id: 'skirt_pleated', name: 'Pleated Crimson-Gold Skirt', nameZh: '红黑金纹百褶裙', group: 'body', pivotPx: [432.0, 705.0], meshCols: 16, meshRows: 14 },
  { id: 'bodice_chest', name: 'Ornate Corset & Gem Pendant', nameZh: '黑红金饰胸衣与粉晶吊坠', group: 'body', pivotPx: [432.0, 585.0], meshCols: 14, meshRows: 12 },
  { id: 'waist_ribbon', name: 'Crimson-Gold Waist Belt', nameZh: '红金腰带', group: 'accessory', pivotPx: [432.0, 690.0], meshCols: 10, meshRows: 4 },
  { id: 'strap_R', name: 'Right Dangling Sash & Tassel', nameZh: '右垂坠红金飘带与流苏', group: 'accessory', pivotPx: [348.0, 718.0], meshCols: 6, meshRows: 14 },
  { id: 'strap_L', name: 'Left Dangling Sash & Tassel', nameZh: '左垂坠红金飘带与流苏', group: 'accessory', pivotPx: [516.0, 718.0], meshCols: 6, meshRows: 14 },
  { id: 'head_fin_R', name: 'Right Fox Ear & Floral Pin', nameZh: '右狐耳与金花发饰', group: 'accessory', pivotPx: [338.0, 188.0], meshCols: 8, meshRows: 8 },
  { id: 'head_fin_L', name: 'Left Fox Ear & Moon Tassel', nameZh: '左狐耳与弯月金流苏', group: 'accessory', pivotPx: [526.0, 188.0], meshCols: 8, meshRows: 8 },
  { id: 'ear_R', name: 'Right Ear', nameZh: '右耳', group: 'head', pivotPx: [352.0, 292.0], meshCols: 4, meshRows: 4 },
  { id: 'ear_L', name: 'Left Ear', nameZh: '左耳', group: 'head', pivotPx: [512.0, 292.0], meshCols: 4, meshRows: 4 },
  { id: 'face_base', name: 'Face Base & Crimson Markings', nameZh: '面底与朱红狐纹', group: 'head', pivotPx: [432.0, 275.0], meshCols: 14, meshRows: 14 },
  { id: 'blush', name: 'Cheek Blush', nameZh: '脸颊红晕', group: 'face', pivotPx: [432.0, 304.0], meshCols: 8, meshRows: 4, includeInSanity: false },
  { id: 'nose', name: 'Nose', nameZh: '鼻子', group: 'face', pivotPx: [432.0, 308.0], meshCols: 2, meshRows: 2 },

  // Right Eye (viewer left)
  { id: 'eye_R_sclera', name: 'Right Eye Sclera', nameZh: '右眼白（蒙版）', group: 'face', pivotPx: [389.5, 281.0], meshCols: 8, meshRows: 4 },
  { id: 'eye_R_iris', name: 'Right Eye Iris', nameZh: '右眼粉紫虹膜', group: 'face', pivotPx: [389.5, 281.0], meshCols: 6, meshRows: 6, clipBy: 'eye_R_sclera' },
  { id: 'eye_R_highlight_sub', name: 'Right Eye Sub Highlight', nameZh: '右眼次高光', group: 'face', pivotPx: [389.5, 281.0], meshCols: 4, meshRows: 4, clipBy: 'eye_R_sclera' },
  { id: 'eye_R_highlight_main', name: 'Right Eye Main Highlight', nameZh: '右眼主高光', group: 'face', pivotPx: [389.5, 281.0], meshCols: 4, meshRows: 4, clipBy: 'eye_R_sclera' },
  { id: 'eye_R_starry', name: 'Right Eye Starry Sparkle', nameZh: '右眼星星眼特效', group: 'face', pivotPx: [389.5, 281.0], meshCols: 4, meshRows: 4, clipBy: 'eye_R_sclera', includeInSanity: false },
  { id: 'eye_R_lashes_lower', name: 'Right Lower Lashes', nameZh: '右下睫毛与红眼睑', group: 'face', pivotPx: [389.5, 293.0], meshCols: 6, meshRows: 2 },
  { id: 'eye_R_lashes_upper', name: 'Right Upper Lashes & Liner', nameZh: '右上睫毛与朱红眼线', group: 'face', pivotPx: [389.5, 273.0], meshCols: 8, meshRows: 4 },
  { id: 'eye_R_crease', name: 'Right Eyelid Crease', nameZh: '右双眼皮褶', group: 'face', pivotPx: [389.5, 260.0], meshCols: 6, meshRows: 2 },
  { id: 'eye_R_closed', name: 'Right Closed Smile Eye', nameZh: '右闭眼笑弧', group: 'face', pivotPx: [389.5, 281.0], meshCols: 8, meshRows: 4, includeInSanity: false },

  // Left Eye (viewer right)
  { id: 'eye_L_sclera', name: 'Left Eye Sclera', nameZh: '左眼白（蒙版）', group: 'face', pivotPx: [474.5, 281.0], meshCols: 8, meshRows: 4 },
  { id: 'eye_L_iris', name: 'Left Eye Iris', nameZh: '左眼粉紫虹膜', group: 'face', pivotPx: [474.5, 281.0], meshCols: 6, meshRows: 6, clipBy: 'eye_L_sclera' },
  { id: 'eye_L_highlight_sub', name: 'Left Eye Sub Highlight', nameZh: '左眼次高光', group: 'face', pivotPx: [474.5, 281.0], meshCols: 4, meshRows: 4, clipBy: 'eye_L_sclera' },
  { id: 'eye_L_highlight_main', name: 'Left Eye Main Highlight', nameZh: '左眼主高光', group: 'face', pivotPx: [474.5, 281.0], meshCols: 4, meshRows: 4, clipBy: 'eye_L_sclera' },
  { id: 'eye_L_starry', name: 'Left Eye Starry Sparkle', nameZh: '左眼星星眼特效', group: 'face', pivotPx: [474.5, 281.0], meshCols: 4, meshRows: 4, clipBy: 'eye_L_sclera', includeInSanity: false },
  { id: 'eye_L_lashes_lower', name: 'Left Lower Lashes', nameZh: '左下睫毛与红眼睑', group: 'face', pivotPx: [474.5, 293.0], meshCols: 6, meshRows: 2 },
  { id: 'eye_L_lashes_upper', name: 'Left Upper Lashes & Liner', nameZh: '左上睫毛与朱红眼线', group: 'face', pivotPx: [474.5, 273.0], meshCols: 8, meshRows: 4 },
  { id: 'eye_L_crease', name: 'Left Eyelid Crease', nameZh: '左双眼皮褶', group: 'face', pivotPx: [474.5, 260.0], meshCols: 6, meshRows: 2 },
  { id: 'eye_L_closed', name: 'Left Closed Smile Eye', nameZh: '左闭眼笑弧', group: 'face', pivotPx: [474.5, 281.0], meshCols: 8, meshRows: 4, includeInSanity: false },

  // 6-Layer AIUEO Mouth
  { id: 'mouth_cavity', name: 'Mouth Cavity Mask', nameZh: '口腔蒙版', group: 'face', pivotPx: [432.0, 337.0], meshCols: 8, meshRows: 6, includeInSanity: false },
  { id: 'mouth_tongue', name: 'Mouth Tongue', nameZh: '舌头', group: 'face', pivotPx: [432.0, 344.0], meshCols: 6, meshRows: 4, clipBy: 'mouth_cavity', includeInSanity: false },
  { id: 'mouth_teeth', name: 'Upper Teeth', nameZh: '上排贝齿', group: 'face', pivotPx: [432.0, 333.0], meshCols: 6, meshRows: 2, clipBy: 'mouth_cavity', includeInSanity: false },
  { id: 'mouth_lip_open', name: 'Open Mouth Lips', nameZh: '张嘴唇线', group: 'face', pivotPx: [432.0, 337.0], meshCols: 8, meshRows: 6, includeInSanity: false },
  { id: 'mouth_pout', name: 'O / Pout Mouth', nameZh: '嘟嘴 / O型口', group: 'face', pivotPx: [432.0, 337.0], meshCols: 6, meshRows: 6, includeInSanity: false },
  { id: 'mouth_closed', name: 'Closed Gentle Smile', nameZh: '闭合微笑唇线', group: 'face', pivotPx: [432.0, 337.0], meshCols: 8, meshRows: 4 },

  // Brows
  { id: 'brow_R', name: 'Right Eyebrow', nameZh: '右眉（支持透眉）', group: 'face', pivotPx: [389.0, 252.0], meshCols: 8, meshRows: 2 },
  { id: 'brow_L', name: 'Left Eyebrow', nameZh: '左眉（支持透眉）', group: 'face', pivotPx: [475.0, 252.0], meshCols: 8, meshRows: 2 },

  // Front Hair, Side Locks, Gold Tassels & Ahoge
  { id: 'hair_side_R', name: 'Right Framing Side Hair', nameZh: '右侧鬓发', group: 'hair', pivotPx: [350.0, 232.0], meshCols: 10, meshRows: 14 },
  { id: 'hair_side_L', name: 'Left Framing Side Hair', nameZh: '左侧鬓发', group: 'hair', pivotPx: [514.0, 232.0], meshCols: 10, meshRows: 14 },
  { id: 'hair_side_R_tassel', name: 'Right Gold Cheek Tassel', nameZh: '右侧垂坠金流苏', group: 'hair', pivotPx: [322.0, 282.0], meshCols: 6, meshRows: 12 },
  { id: 'hair_side_L_tassel', name: 'Left Gold Cheek Tassel', nameZh: '左侧垂坠金流苏', group: 'hair', pivotPx: [542.0, 282.0], meshCols: 6, meshRows: 12 },
  { id: 'hair_bangs', name: 'Front Bangs & Crown Gem', nameZh: '前刘海与额饰', group: 'hair', pivotPx: [432.0, 162.0], meshCols: 14, meshRows: 12 },
  { id: 'ahoge', name: 'Crown Ahoge', nameZh: '呆毛', group: 'hair', pivotPx: [432.0, 122.0], meshCols: 6, meshRows: 6 },
];

const REQUIRED_FILES = [...PARTS.map((p) => `${p.id}.png`), 'avatar.png'];
assertSourcesExist(SRC_DIR, REQUIRED_FILES);

const writer = createAtomicPackWriter(TARGET_DIR, PACK_ID, W, H);
try {
  for (const part of PARTS) {
    const raw = loadRequiredPng(SRC_DIR, `${part.id}.png`, W, H);
    const rgba = extractLayerAlpha(raw, { mode: 'native', label: `${part.id}.png` });
    writer.registerPart({
      ...part,
      png: rgba,
    });
  }

  const avatarPng = PNG.sync.read(fs.readFileSync(path.join(SRC_DIR, 'avatar.png')));
  writer.writeAvatar(avatarPng);

  const sanityOut = process.env.LUNAHSIN_SANITY_OUT || null;
  const rig = writer.commit(
    {
      modelName: 'Luna 2 — Cosplay Hsin · Commercial NB3 Live2D v2',
      version: '2.0.0-nb3-rgba',
      headPivot: [432.0, 368.0],
      neckPivot: [432.0, 412.0],
      eyeLCenter: [474.5, 281.0],
      eyeRCenter: [389.5, 281.0],
      mouthCenter: [432.0, 337.0],
      bust: {
        left: [488.0, 560.0],
        right: [376.0, 560.0],
        radius: [58.0, 52.0],
        amount: 0.72,
      },
    },
    sanityOut
  );

  console.log(
    `Packed ${rig.parts.length} parts for "${PACK_ID}" into ${TARGET_DIR} (schema: ${rig.schema}).`
  );
} catch (err) {
  writer.abort();
  throw err;
}
