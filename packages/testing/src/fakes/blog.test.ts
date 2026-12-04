import {
  blogPlanRepositoryContract,
  blogPostRepositoryContract,
} from '../contracts/blog.contract.ts';
import { InMemoryBlogPlanRepository, InMemoryBlogPostRepository } from './blog.ts';

blogPostRepositoryContract('InMemoryBlogPostRepository', () =>
  Promise.resolve(new InMemoryBlogPostRepository()),
);

blogPlanRepositoryContract('InMemoryBlogPlanRepository', () =>
  Promise.resolve(new InMemoryBlogPlanRepository()),
);
