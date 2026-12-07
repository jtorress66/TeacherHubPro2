import { sourceStoreContract } from '../contracts/sources.contract.ts';
import { InMemorySourceStore } from './sources.ts';

sourceStoreContract('InMemorySourceStore', () => Promise.resolve(new InMemorySourceStore()));
