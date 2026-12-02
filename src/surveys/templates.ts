// Draft survey checklists per job type. Edit freely: question ids are stable keys
// stored in the database and exports, so rename text but keep ids.
//
// "photo" questions prompt for photos tagged to that question.
// "measure" questions prompt for a measurement tagged to that question (feeds the SketchUp model).

export type QuestionType = 'yesno' | 'select' | 'multi' | 'text' | 'number' | 'measure' | 'photo';

export interface Question {
  id: string;
  text: string;
  type: QuestionType;
  options?: string[];
  unit?: string; // for number questions
  help?: string;
}

export interface Section {
  title: string;
  questions: Question[];
}

export interface JobType {
  key: string;
  label: string;
  sections: Section[];
}

const q = (id: string, text: string, type: QuestionType, extra: Partial<Question> = {}): Question => ({ id, text, type, ...extra });

/** Asked on every job. */
export const COMMON_SECTIONS: Section[] = [
  {
    title: 'Client & project',
    questions: [
      q('c.goal', 'In the client\'s words, what do they want done?', 'text'),
      q('c.why', 'Why now? (sale, damage, growing family, aging in place...)', 'text'),
      q('c.budget', 'Budget range', 'select', { options: ['Under $10k', '$10-25k', '$25-50k', '$50-100k', '$100k+', 'Not shared'] }),
      q('c.timeline', 'Desired start / finish', 'text'),
      q('c.decision', 'Who makes the decision? Anyone else to meet?', 'text'),
      q('c.other_bids', 'Getting other bids?', 'yesno'),
      q('c.occupied', 'Will the home be occupied during work?', 'yesno'),
      q('c.design', 'Who is designing? (us, architect, client has plans)', 'select', { options: ['Us', 'Architect / designer', 'Client has plans', 'Not decided'] }),
      q('c.finishes', 'Finish level', 'select', { options: ['Builder grade', 'Mid-range', 'High-end', 'Client supplying'] }),
    ],
  },
  {
    title: 'Site & access',
    questions: [
      q('s.house_year', 'Approx. year built', 'number'),
      q('s.lead', 'Built before 1978 (lead paint rules)?', 'yesno'),
      q('s.access', 'Access for crew, materials, dumpster', 'multi', { options: ['Driveway', 'Street parking only', 'Narrow side yard', 'Stairs only', 'HOA rules', 'Gate code'] }),
      q('s.utilities', 'Utility locations noted (panel, water shutoff, gas)', 'photo'),
      q('s.panel', 'Electrical panel size / spare capacity', 'text', { help: 'Photo the panel label' }),
      q('s.permits', 'Permit likely needed?', 'select', { options: ['Yes', 'No', 'Check with city'] }),
      q('s.pets_kids', 'Pets / kids / schedule constraints', 'text'),
      q('s.overview_photos', 'Overview photos (street view, all sides, work area)', 'photo'),
    ],
  },
];

export const JOB_TYPES: JobType[] = [
  {
    key: 'kitchen', label: 'Kitchen remodel', sections: [{
      title: 'Kitchen', questions: [
        q('k.layout', 'Room length x width', 'measure'),
        q('k.ceiling', 'Ceiling height', 'measure'),
        q('k.openings', 'Windows / doors / openings (size and position)', 'measure', { help: 'One measurement per opening, label W1, D1...' }),
        q('k.scope', 'Scope', 'select', { options: ['Full gut', 'Cabinets + counters', 'Cosmetic refresh'] }),
        q('k.layout_change', 'Moving plumbing, gas or walls?', 'multi', { options: ['Sink', 'Range / gas', 'Dishwasher', 'Remove wall', 'Add island', 'No changes'] }),
        q('k.wall_bearing', 'Any wall to remove load-bearing?', 'select', { options: ['Yes', 'No', 'Unknown'] }),
        q('k.cabinets', 'Cabinet type', 'select', { options: ['Stock', 'Semi-custom', 'Custom', 'Reface'] }),
        q('k.counters', 'Countertop material', 'select', { options: ['Laminate', 'Quartz', 'Granite', 'Butcher block', 'Other'] }),
        q('k.appliances', 'Appliances (new / reuse, sizes)', 'text'),
        q('k.flooring', 'Flooring in scope?', 'yesno'),
        q('k.lighting', 'Lighting changes (recessed, under-cab, pendants)', 'text'),
        q('k.vent', 'Range hood vented outside?', 'yesno'),
        q('k.photos', 'Photos of every wall, ceiling, floor, under sink', 'photo'),
      ] }],
  },
  {
    key: 'bath', label: 'Bathroom remodel', sections: [{
      title: 'Bathroom', questions: [
        q('b.layout', 'Room length x width', 'measure'),
        q('b.ceiling', 'Ceiling height', 'measure'),
        q('b.openings', 'Window / door sizes and positions', 'measure'),
        q('b.scope', 'Scope', 'select', { options: ['Full gut', 'Tub/shower only', 'Vanity + fixtures', 'Cosmetic'] }),
        q('b.shower', 'Shower / tub plan', 'select', { options: ['Keep tub', 'Tub to walk-in shower', 'New tub', 'Curbless shower'] }),
        q('b.fixtures_move', 'Moving fixtures?', 'multi', { options: ['Toilet', 'Vanity', 'Shower', 'None'] }),
        q('b.subfloor', 'Signs of water damage / soft subfloor?', 'yesno'),
        q('b.fan', 'Exhaust fan vented outside?', 'yesno'),
        q('b.tile', 'Tile areas and type', 'text'),
        q('b.vanity', 'Vanity size / single or double', 'text'),
        q('b.access_below', 'Access below (basement / crawl) for plumbing?', 'yesno'),
        q('b.photos', 'Photos of every wall, fixtures, floor, below if accessible', 'photo'),
      ] }],
  },
  {
    key: 'deck', label: 'Deck / patio', sections: [{
      title: 'Deck', questions: [
        q('d.size', 'Desired deck footprint (L x W)', 'measure'),
        q('d.height', 'Height off grade at house and at far edge', 'measure'),
        q('d.existing', 'Existing deck?', 'select', { options: ['None', 'Replace', 'Resurface only', 'Extend'] }),
        q('d.attach', 'Attached to house or freestanding?', 'select', { options: ['Attached (ledger)', 'Freestanding'] }),
        q('d.siding', 'Siding type at ledger', 'text'),
        q('d.material', 'Decking material', 'select', { options: ['Pressure treated', 'Composite', 'PVC', 'Cedar', 'Hardwood'] }),
        q('d.railing', 'Railing type', 'select', { options: ['Wood', 'Composite', 'Aluminum', 'Cable', 'Glass', 'None needed'] }),
        q('d.stairs', 'Stairs: how many, where', 'text'),
        q('d.slope', 'Yard slope / soil notes', 'text'),
        q('d.obstacles', 'Obstacles (AC unit, windows, dryer vent, hose bib, utilities)', 'text'),
        q('d.extras', 'Extras', 'multi', { options: ['Lighting', 'Pergola', 'Roof', 'Built-in benches', 'Skirting', 'Hot tub load'] }),
        q('d.photos', 'Photos of house wall, yard, all angles', 'photo'),
      ] }],
  },
  {
    key: 'addition', label: 'Addition', sections: [{
      title: 'Addition', questions: [
        q('a.use', 'Use of new space', 'text'),
        q('a.footprint', 'Desired footprint (L x W)', 'measure'),
        q('a.stories', 'Stories', 'select', { options: ['1', '2', 'Second story over existing'] }),
        q('a.foundation', 'Foundation', 'select', { options: ['Slab', 'Crawl', 'Full basement', 'Match existing', 'Unknown'] }),
        q('a.setbacks', 'Distance to property lines (setbacks)', 'measure'),
        q('a.tie_in', 'Where does it tie into the house? Roof tie-in style', 'text'),
        q('a.existing_heights', 'Existing floor, ceiling, eave heights', 'measure'),
        q('a.hvac', 'HVAC plan (extend existing, mini-split)', 'text'),
        q('a.plumbing', 'Plumbing in addition?', 'yesno'),
        q('a.survey', 'Has property survey / plat?', 'yesno'),
        q('a.photos', 'Photos of tie-in wall, roofline, yard, existing structure', 'photo'),
      ] }],
  },
  {
    key: 'roofing', label: 'Roofing', sections: [{
      title: 'Roof', questions: [
        q('r.type', 'Current roofing', 'select', { options: ['Asphalt shingle', 'Metal', 'Tile', 'Flat / membrane', 'Wood shake'] }),
        q('r.layers', 'Layers to tear off', 'number'),
        q('r.pitch', 'Pitch (x/12)', 'number', { unit: '/12' }),
        q('r.planes', 'Roof plane dimensions (each plane L x W)', 'measure'),
        q('r.stories', 'Stories / walkable?', 'select', { options: ['1 story, walkable', '2 story, walkable', 'Steep, needs harness', 'Multiple'] }),
        q('r.penetrations', 'Penetrations', 'multi', { options: ['Chimney', 'Skylights', 'Vents', 'Satellite', 'Solar'] }),
        q('r.decking', 'Soft spots / decking damage?', 'yesno'),
        q('r.leaks', 'Active leaks? Where?', 'text'),
        q('r.gutters', 'Gutters in scope?', 'yesno'),
        q('r.ventilation', 'Attic ventilation (ridge, soffit, box)', 'text'),
        q('r.photos', 'Photos of every plane, flashing, attic underside', 'photo'),
      ] }],
  },
  {
    key: 'siding', label: 'Siding / exterior', sections: [{
      title: 'Siding', questions: [
        q('si.material', 'Current / new siding', 'text'),
        q('si.walls', 'Wall dimensions (each elevation L x H)', 'measure'),
        q('si.openings', 'Window and door counts per elevation', 'text'),
        q('si.rot', 'Rot or sheathing damage?', 'yesno'),
        q('si.trim', 'Trim, soffit, fascia in scope?', 'multi', { options: ['Trim', 'Soffit', 'Fascia', 'Gutters'] }),
        q('si.photos', 'Photos of each elevation and damage', 'photo'),
      ] }],
  },
  {
    key: 'flooring', label: 'Flooring', sections: [{
      title: 'Flooring', questions: [
        q('f.rooms', 'Room dimensions (one per room)', 'measure'),
        q('f.current', 'Current flooring', 'text'),
        q('f.new', 'New flooring', 'select', { options: ['LVP', 'Hardwood', 'Engineered', 'Tile', 'Carpet', 'Laminate'] }),
        q('f.subfloor', 'Subfloor type / condition, any level issues', 'text'),
        q('f.transitions', 'Transitions, stairs, trim', 'text'),
        q('f.furniture', 'Furniture moving needed?', 'yesno'),
        q('f.photos', 'Photos of each room and subfloor if visible', 'photo'),
      ] }],
  },
  {
    key: 'basement', label: 'Basement finish', sections: [{
      title: 'Basement', questions: [
        q('bs.size', 'Basement dimensions', 'measure'),
        q('bs.ceiling', 'Ceiling height (lowest point: ducts, beams)', 'measure'),
        q('bs.moisture', 'Moisture / water history?', 'yesno'),
        q('bs.egress', 'Egress window present / needed?', 'select', { options: ['Present', 'Needed', 'Not a bedroom'] }),
        q('bs.rooms', 'Rooms wanted (bed, bath, rec, bar...)', 'text'),
        q('bs.mechanicals', 'Mechanicals to work around', 'photo'),
        q('bs.photos', 'Photos of all walls, ceiling, floor drains', 'photo'),
      ] }],
  },
  {
    key: 'windows_doors', label: 'Windows / doors', sections: [{
      title: 'Openings', questions: [
        q('w.list', 'Each opening: rough width x height', 'measure', { help: 'Label W1, W2, D1...' }),
        q('w.type', 'Install type', 'select', { options: ['Insert / pocket', 'Full frame', 'New opening'] }),
        q('w.style', 'Styles (double hung, slider, casement...)', 'text'),
        q('w.photos', 'Photo of each opening inside and out', 'photo'),
      ] }],
  },
  {
    key: 'painting', label: 'Painting', sections: [{
      title: 'Painting', questions: [
        q('p.where', 'Interior / exterior', 'select', { options: ['Interior', 'Exterior', 'Both'] }),
        q('p.rooms', 'Rooms / surfaces with dimensions', 'measure'),
        q('p.prep', 'Prep needs (patching, peeling, caulk)', 'text'),
        q('p.colors', 'Colors chosen?', 'yesno'),
        q('p.photos', 'Photos of each area', 'photo'),
      ] }],
  },
  {
    key: 'other', label: 'Other / general repair', sections: [{
      title: 'Details', questions: [
        q('o.description', 'Describe the work', 'text'),
        q('o.measure', 'Key measurements', 'measure'),
        q('o.photos', 'Photos', 'photo'),
      ] }],
  },
];

export const jobTypeByKey = (key: string) => JOB_TYPES.find((t) => t.key === key) ?? JOB_TYPES[JOB_TYPES.length - 1];

/** Full checklist for a job: common sections then the job-type sections. */
export const sectionsFor = (key: string): Section[] => [...jobTypeByKey(key).sections, ...COMMON_SECTIONS];

export const allQuestions = (key: string) => sectionsFor(key).flatMap((s) => s.questions);
