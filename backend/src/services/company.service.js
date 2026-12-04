import * as model from '../models/company.model.js';
import { AppError } from '../utils/errors.js';

export async function company(id) {
  const { data, error } = await model.one(id);
  if (error) throw new AppError('INTERNAL_ERROR', 'Could not read company');
  if (!data) throw new AppError('NOT_FOUND', 'Company not found');
  if (!data.is_active) throw new AppError('COMPANY_INACTIVE', 'Company is inactive');
  return data;
}

export async function companies(query, activeOnly = true) {
  const { data, count, error } = await model.list(query, activeOnly);
  if (error) throw new AppError('INTERNAL_ERROR', 'Could not read companies');
  return { data, meta: { ...query, total: count } };
}
