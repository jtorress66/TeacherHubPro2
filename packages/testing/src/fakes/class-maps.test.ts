import { classMapRepositoryContract } from '../contracts/class-maps.contract.ts';
import { InMemoryClassMapRepository } from './class-maps.ts';

classMapRepositoryContract('InMemory', () => new InMemoryClassMapRepository());
