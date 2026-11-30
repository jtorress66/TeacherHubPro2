import {
  announcementRepositoryContract,
  schoolEventRepositoryContract,
} from '../contracts/school-news.contract.ts';
import { InMemoryAnnouncementRepository, InMemorySchoolEventRepository } from './school-news.ts';

announcementRepositoryContract(
  'InMemoryAnnouncementRepository',
  () => new InMemoryAnnouncementRepository(),
);
schoolEventRepositoryContract(
  'InMemorySchoolEventRepository',
  () => new InMemorySchoolEventRepository(),
);
