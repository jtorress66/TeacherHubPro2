import { lunchMenuRepositoryContract } from '../contracts/lunch-menu.contract.ts';
import { InMemoryLunchMenuRepository } from './lunch-menu.ts';

lunchMenuRepositoryContract('InMemoryLunchMenuRepository', () => new InMemoryLunchMenuRepository());
