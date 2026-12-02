import { type CaseSearchCriteria } from '../data/search';
import { type CaseSearchFormComponent } from './case-search-form';

export type SearchMode = 'replace' | 'refine';

export class CaseSearchBuilder {
  private readonly criteria: CaseSearchCriteria;
  private applied = false;

  constructor(
    private readonly form: CaseSearchFormComponent,
    criteria: CaseSearchCriteria,
    private readonly mode: SearchMode,
  ) {
    this.criteria = structuredClone(criteria);
  }

  withCriteria(criteria: CaseSearchCriteria): CaseSearchBuilder {
    return new CaseSearchBuilder(this.form, { ...this.criteria, ...criteria }, this.mode);
  }

  async apply(): Promise<this> {
    this.applied = false;
    await this.form.applyCriteria(this.criteria, this.mode);
    this.applied = true;
    return this;
  }

  async search(): Promise<void> {
    if (!this.applied) throw new Error('Apply the search criteria before submitting the search.');
    await this.form.submit();
  }
}
