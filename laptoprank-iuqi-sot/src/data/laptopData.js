/**
 * Backward-compatible exports for older modules.
 * The active application uses only local illustrative alternatives.
 */
import { MOCK_LAPTOPS } from './mockData.js';

export const RESEARCH_LAPTOPS = MOCK_LAPTOPS;

export function getResearchLaptops() {
  return MOCK_LAPTOPS;
}

export function getAllLaptops() {
  return MOCK_LAPTOPS;
}
