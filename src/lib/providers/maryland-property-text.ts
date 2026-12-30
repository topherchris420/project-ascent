import { addressTokenForms } from './dc-public-records';

export type MarylandParcel = {
  parcelId: string;
  address: string;
  city: string;
  county: string;
  zip: string;
  lat: number;
  lng: number;
  sqft: number;
  grade: number;
  yearBuilt: number;
};

const NEWLINE = 10;
/** Bytes that end an address word: space, comma, period and number sign. */
const SEPARATORS = new Set([32, 44, 46, 35]);

export function marylandParcelFrom(line: string): MarylandParcel {
  const [parcelId, address, city, county, zip, lat, lng, sqft, grade, yearBuilt] = line.split(',');
  return {
    parcelId,
    address,
    city,
    county,
    zip,
    lat: +lat,
    lng: +lng,
    sqft: +sqft,
    grade: +grade,
    yearBuilt: +yearBuilt,
  };
}

/**
 * The Maryland property file kept as one block of text, one home per line in parcel order. Turning all 462,000 homes
 * into objects and indexing their words took seconds and hundreds of megabytes on each new server before the first
 * keystroke could be answered. Here a home is found by position and a search reads only the lines that contain one of
 * its words.
 */
export class MarylandPropertyText {
  /** The same bytes in upper case, so the few mixed-case records match too. Positions are identical. */
  private readonly upper: Buffer;
  private readonly start: number;

  constructor(private readonly bytes: Buffer) {
    // Both would break reading by position: a quoted field can hold a comma, and other letters span several bytes.
    if (bytes.includes('"')) throw new Error('Maryland property text has quoted fields.');
    const text = bytes.toString('latin1');
    if (/[\x80-\xff]/.test(text)) throw new Error('Maryland property text is not plain ASCII.');
    this.upper = Buffer.from(text.toUpperCase(), 'latin1');
    this.start = bytes.indexOf(NEWLINE) + 1;
  }

  private lineStart(position: number) {
    return position <= this.start ? this.start : this.bytes.lastIndexOf(NEWLINE, position - 1) + 1;
  }
  private lineAt(start: number) {
    const end = this.bytes.indexOf(NEWLINE, start);
    return this.bytes.toString('latin1', start, end < 0 ? this.bytes.length : end);
  }

  get(parcelId: string): MarylandParcel | null {
    let low = this.start,
      high = this.bytes.length;
    while (low < high) {
      const start = this.lineStart((low + high) >> 1);
      const line = this.lineAt(start);
      const id = line.slice(0, line.indexOf(','));
      if (id === parcelId) return marylandParcelFrom(line);
      if (id < parcelId) low = start + line.length + 1;
      else high = start;
    }
    return null;
  }

  /**
   * Homes whose line contains a word of the search, in file order. It is a superset of the matches: the caller applies
   * the exact rule. Every word but the last must be whole, so one of those, preferably a number, narrows it fastest.
   */
  *candidates(terms: readonly string[]): Generator<MarylandParcel> {
    const whole = terms.slice(0, -1);
    const term = whole.find(word => /^\d/.test(word)) ?? [...whole].sort((a, b) => b.length - a.length)[0];
    const starts = new Set<number>();
    for (const form of addressTokenForms(term ?? terms[terms.length - 1], term === undefined)) {
      const word = Buffer.from(form.text, 'latin1');
      for (let at = this.upper.indexOf(word, this.start); at >= 0; at = this.upper.indexOf(word, at + 1)) {
        if (!SEPARATORS.has(this.upper[at - 1])) continue;
        if (form.whole && !SEPARATORS.has(this.upper[at + word.length])) continue;
        starts.add(this.lineStart(at));
      }
    }
    for (const start of [...starts].sort((a, b) => a - b)) yield marylandParcelFrom(this.lineAt(start));
  }
}
