import { blogPostRepositoryContract } from '../contracts/blog.contract.ts';
import { InMemoryBlogPostRepository } from './blog.ts';

blogPostRepositoryContract('InMemoryBlogPostRepository', () =>
  Promise.resolve(new InMemoryBlogPostRepository()),
);
