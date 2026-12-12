// DailyCare store (Role 11): the ONE shared record of water (ml), sleep (hours) and steps per day.
// Any module may read; writes go through these functions so validation and events stay consistent.
// Steps are entered by the user in the MVP (no sensor). Sleep is the night that ENDED on `date`.

const COL = 'kyrosia.dailycare.days';
export const DAILYCARE_LIMITS = Object.freeze({ waterMaxMl: 10000, glassMinMl: 50, glassMaxMl: 1000, sleepMax: 24, stepsMax: 100000 });

export function localDate(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// stepsSource: 'manual' (typed in) or 'route-lab' (estimated by the phone's motion sensor in Route Lab)
const blank = (date) => ({ id: date, date, waterMl: 0, sleepHours: null, steps: null, stepsSource: null, updatedAt: null });
export const STEP_SOURCES = Object.freeze(['manual', 'route-lab']);

export function createDailyCare(data, bus, { now = () => new Date().toISOString() } = {}) {
  async function get(date) { return (await data.get(COL, date)) ?? blank(date); }

  async function write(date, field, mutate) {
    const rec = await get(date);
    const r = mutate(rec);
    if (!r.ok) return r;
    rec.updatedAt = now();
    await data.put(COL, date, rec);
    await bus.emit('dailycare.updated', { date, field });
    return { ok: true, record: rec };
  }

  return {
    get,
    async list() { return (await data.list(COL)).sort((a, b) => (a.date < b.date ? -1 : 1)); },
    addWater(date, ml) {
      return write(date, 'water', (rec) => {
        if (!Number.isFinite(ml) || ml === 0) return { ok: false, code: 'water.invalid' };
        const next = Math.round(rec.waterMl + ml);
        if (next < 0) { rec.waterMl = 0; return { ok: true }; }
        if (next > DAILYCARE_LIMITS.waterMaxMl) return { ok: false, code: 'water.tooMuch' };
        rec.waterMl = next; return { ok: true };
      });
    },
    setSleep(date, hours) {
      return write(date, 'sleep', (rec) => {
        if (hours === null) { rec.sleepHours = null; return { ok: true }; }
        if (!Number.isFinite(hours) || hours < 0 || hours > DAILYCARE_LIMITS.sleepMax) return { ok: false, code: 'sleep.invalid' };
        rec.sleepHours = Math.round(hours * 4) / 4; return { ok: true };
      });
    },
    setSteps(date, steps, { source = 'manual' } = {}) {
      return write(date, 'steps', (rec) => {
        if (steps === null) { rec.steps = null; rec.stepsSource = null; return { ok: true }; }
        if (!Number.isInteger(steps) || steps < 0 || steps > DAILYCARE_LIMITS.stepsMax) return { ok: false, code: 'steps.invalid' };
        if (!STEP_SOURCES.includes(source)) return { ok: false, code: 'steps.invalid' };
        rec.steps = steps; rec.stepsSource = source; return { ok: true };
      });
    },
  };
}
