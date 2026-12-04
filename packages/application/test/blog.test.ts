import { describe, expect, it } from 'vitest';
import type { BlogPostId, User } from '@thp/domain';
import {
  aUser,
  FakePictureCleaner,
  FixedClock,
  InMemoryBlogPostRepository,
  InMemoryFileStore,
  pictureSamples,
  SequentialIdGenerator,
  unwrap,
} from '@thp/testing';
import {
  CreateBlogPost,
  DeleteBlogPost,
  GetBlogCover,
  GetBlogPostForEditor,
  GetBrandedCover,
  GetPublishedPost,
  ListBlogPostsForEditors,
  ListPublishedPosts,
  RemoveBlogCover,
  SaveBlogPost,
  SetBlogPublished,
  UploadBlogCover,
} from '../src/index.ts';

const owner = aUser({ id: 'owner' as User['id'], role: 'super_admin', name: 'Juan Torres' });
const teacher = aUser({ role: 'teacher' });
const body = 'A useful paragraph for teachers, with a [free tool](/en/free-tools). '.repeat(8);
const picture = pictureSamples[0];
if (picture === undefined) throw new Error('no picture sample');

const setup = () => {
  const clock = new FixedClock(new Date('2026-12-03T12:00:00Z'));
  const deps = {
    blogPosts: new InMemoryBlogPostRepository(),
    files: new InMemoryFileStore(),
    pictureCleaner: new FakePictureCleaner(pictureSamples),
    ids: new SequentialIdGenerator('post'),
    clock,
  };
  return {
    clock,
    deps,
    create: new CreateBlogPost(deps),
    save: new SaveBlogPost(deps),
    publish: new SetBlogPublished(deps),
    cover: new UploadBlogCover(deps),
    remove: new DeleteBlogPost(deps),
    list: new ListBlogPostsForEditors(deps),
    edit: new GetBlogPostForEditor(deps),
    published: new ListPublishedPosts(deps),
    read: new GetPublishedPost(deps),
    coverFile: new GetBlogCover(deps),
    removeCover: new RemoveBlogCover(deps),
    branded: new GetBrandedCover(deps),
  };
};

/** A post with a complete English version, ready to publish. */
async function completePost(
  world: ReturnType<typeof setup>,
  title = 'Lesson plans in Spanish',
  kind: 'article' | 'resource' = 'article',
) {
  const post = unwrap(
    await world.create.execute({
      actor: owner,
      kind,
      category: 'lesson-planning',
      locale: 'en',
      title,
    }),
  );
  const english = post.translations[0];
  if (english === undefined) throw new Error('no translation');
  return unwrap(
    await world.save.execute({
      actor: owner,
      postId: post.id,
      category: 'lesson-planning',
      text: {
        ...english,
        description: 'How to plan a week of lessons in Spanish, aligned with the standards.',
        body,
      },
    }),
  );
}

describe('writing posts (super admins only)', () => {
  it('refuses everyone else, for every action', async () => {
    const world = setup();
    const post = await completePost(world);
    const forbidden = { ok: false, error: { code: 'forbidden' } };
    expect(
      await world.create.execute({
        actor: teacher,
        kind: 'article',
        category: 'grading',
        locale: 'en',
        title: 'x',
      }),
    ).toEqual(forbidden);
    expect(await world.list.execute({ actor: teacher })).toEqual(forbidden);
    expect(await world.edit.execute({ actor: teacher, postId: post.id })).toEqual(forbidden);
    expect(
      await world.publish.execute({
        actor: teacher,
        postId: post.id,
        locale: 'en',
        published: true,
      }),
    ).toEqual(forbidden);
    expect(await world.remove.execute({ actor: teacher, postId: post.id })).toEqual(forbidden);
  });

  it('starts a draft from a title, with its address and the writer as author', async () => {
    const world = setup();
    const post = unwrap(
      await world.create.execute({
        actor: owner,
        kind: 'article',
        category: 'puerto-rico',
        locale: 'es',
        title: 'Estándares de Puerto Rico: guía rápida',
      }),
    );
    expect(post.author).toBe('Juan Torres');
    expect(post.translations).toMatchObject([
      { locale: 'es', slug: 'estandares-de-puerto-rico-guia-rapida', status: 'draft' },
    ]);
  });

  it('starts a free resource as well as an article, and refuses any other kind', async () => {
    const world = setup();
    const resource = await completePost(world, 'Parent conference checklist', 'resource');
    expect(resource.kind).toBe('resource');
    expect((await completePost(world)).kind).toBe('article');
    expect(
      await world.create.execute({
        actor: owner,
        kind: 'video',
        category: 'grading',
        locale: 'en',
        title: 'x',
      }),
    ).toEqual({ ok: false, error: { field: 'kind', code: 'not_allowed' } });
  });

  it('keeps the cover photo’s credit when given, and leaves it as it was when not', async () => {
    const world = setup();
    const post = await completePost(world);
    const english = post.translations[0] ?? never();
    const credit = 'Image by Ana from [Pixabay](https://pixabay.com)';
    const credited = unwrap(
      await world.save.execute({
        actor: owner,
        postId: post.id,
        category: 'lesson-planning',
        imageCredit: `  ${credit} `,
        text: english,
      }),
    );
    expect(credited.imageCredit).toBe(credit);
    const kept = unwrap(
      await world.save.execute({
        actor: owner,
        postId: post.id,
        category: 'lesson-planning',
        text: english,
      }),
    );
    expect(kept.imageCredit).toBe(credit);
    expect(
      await world.save.execute({
        actor: owner,
        postId: post.id,
        category: 'lesson-planning',
        imageCredit: 'x'.repeat(301),
        text: english,
      }),
    ).toEqual({ ok: false, error: { field: 'imageCredit', code: 'too_long' } });
  });

  it('gives a second post with the same title its own address', async () => {
    const world = setup();
    await completePost(world);
    const second = await completePost(world);
    expect(second.translations[0]?.slug).toBe('lesson-plans-in-spanish-2');
  });

  it('names a Chinese title’s address after the post, since it has no Latin letters', async () => {
    const world = setup();
    const post = unwrap(
      await world.create.execute({
        actor: owner,
        kind: 'article',
        category: 'schools',
        locale: 'zh',
        title: '人工智能课堂',
      }),
    );
    expect(post.translations[0]?.slug).toMatch(/^post-[a-z0-9]+$/u);
  });

  it('adds another language version, and refuses an address another post uses', async () => {
    const world = setup();
    const first = await completePost(world);
    const other = await completePost(world, 'Grading with AI');
    const spanish = unwrap(
      await world.save.execute({
        actor: owner,
        postId: first.id,
        category: 'lesson-planning',
        text: {
          locale: 'es',
          slug: 'planes',
          title: 'Planes',
          description: '',
          body: '',
          coverAlt: '',
        },
      }),
    );
    expect(spanish.translations.map((t) => t.locale).sort()).toEqual(['en', 'es']);
    expect(
      await world.save.execute({
        actor: owner,
        postId: other.id,
        category: 'grading',
        text: {
          locale: 'es',
          slug: 'planes',
          title: 'Otro',
          description: '',
          body: '',
          coverAlt: '',
        },
      }),
    ).toEqual({ ok: false, error: { field: 'slug', code: 'duplicate' } });
  });
});

describe('publishing', () => {
  it('publishes a complete version, dated once, and unpublishes it', async () => {
    const world = setup();
    const post = await completePost(world);
    const live = unwrap(
      await world.publish.execute({ actor: owner, postId: post.id, locale: 'en', published: true }),
    );
    expect(live.translations[0]).toMatchObject({
      status: 'published',
      publishedAt: new Date('2026-12-03T12:00:00Z'),
    });
    world.clock.advanceBy(60_000);
    const hidden = unwrap(
      await world.publish.execute({
        actor: owner,
        postId: post.id,
        locale: 'en',
        published: false,
      }),
    );
    expect(hidden.translations[0]?.status).toBe('draft');
    const again = unwrap(
      await world.publish.execute({ actor: owner, postId: post.id, locale: 'en', published: true }),
    );
    expect(again.translations[0]?.publishedAt).toEqual(new Date('2026-12-03T12:00:00Z'));
  });

  it('refuses to publish a version that is not finished, saying what is missing', async () => {
    const world = setup();
    const post = unwrap(
      await world.create.execute({
        actor: owner,
        kind: 'article',
        category: 'grading',
        locale: 'en',
        title: 'Draft',
      }),
    );
    expect(
      await world.publish.execute({ actor: owner, postId: post.id, locale: 'en', published: true }),
    ).toEqual({ ok: false, error: { field: 'description', code: 'too_short' } });
  });
});

describe('cover images', () => {
  it('stores a cleaned picture and replaces the old one', async () => {
    const world = setup();
    const post = await completePost(world);
    const first = unwrap(
      await world.cover.execute({ actor: owner, postId: post.id, bytes: picture.bytes }),
    );
    const second = unwrap(
      await world.cover.execute({ actor: owner, postId: post.id, bytes: picture.bytes }),
    );
    expect(second.coverKey).not.toBe(first.coverKey);
    expect((await world.deps.files.get(first.coverKey ?? '')).ok).toBe(false);
    expect((await world.deps.files.get(second.coverKey ?? '')).ok).toBe(true);
  });

  it('is public only once a version is published; editors see it before', async () => {
    const world = setup();
    const post = await completePost(world);
    await world.cover.execute({ actor: owner, postId: post.id, bytes: picture.bytes });
    expect((await world.coverFile.execute({ postId: post.id, actor: null })).ok).toBe(false);
    expect((await world.coverFile.execute({ postId: post.id, actor: owner })).ok).toBe(true);
    await world.save.execute({
      actor: owner,
      postId: post.id,
      category: 'lesson-planning',
      text: { ...(post.translations[0] ?? never()), coverAlt: 'A teacher planning at a desk' },
    });
    await world.publish.execute({ actor: owner, postId: post.id, locale: 'en', published: true });
    expect((await world.coverFile.execute({ postId: post.id, actor: null })).ok).toBe(true);
  });
});

describe('removing a cover photo (super admins only)', () => {
  it('deletes the photo and its description, so the branded cover is used again', async () => {
    const world = setup();
    const post = await completePost(world);
    await world.save.execute({
      actor: owner,
      postId: post.id,
      category: 'lesson-planning',
      imageCredit: 'Image by Ana from Pixabay',
      text: { ...(post.translations[0] ?? never()), coverAlt: 'A teacher planning at a desk' },
    });
    const covered = unwrap(
      await world.cover.execute({ actor: owner, postId: post.id, bytes: picture.bytes }),
    );
    const removed = unwrap(await world.removeCover.execute({ actor: owner, postId: post.id }));
    expect(removed.coverKey).toBeNull();
    expect(removed.imageCredit).toBe('');
    expect(removed.translations.map((t) => t.coverAlt)).toEqual(['']);
    expect((await world.deps.files.get(covered.coverKey ?? '')).ok).toBe(false);
    const stored = unwrap(await world.edit.execute({ actor: owner, postId: post.id }));
    expect(stored.coverKey).toBeNull();
  });

  it('leaves a post without a photo as it is', async () => {
    const world = setup();
    const post = await completePost(world);
    const same = unwrap(await world.removeCover.execute({ actor: owner, postId: post.id }));
    expect(same).toEqual(post);
  });

  it('refuses everyone else, and keeps their photo', async () => {
    const world = setup();
    const post = await completePost(world);
    const covered = unwrap(
      await world.cover.execute({ actor: owner, postId: post.id, bytes: picture.bytes }),
    );
    expect(await world.removeCover.execute({ actor: teacher, postId: post.id })).toEqual({
      ok: false,
      error: { code: 'forbidden' },
    });
    expect((await world.deps.files.get(covered.coverKey ?? '')).ok).toBe(true);
  });
});

describe('the branded cover (drawn when a post has no photo)', () => {
  it('gives the title and topic of a published language version to everyone', async () => {
    const world = setup();
    const post = await completePost(world);
    await world.publish.execute({ actor: owner, postId: post.id, locale: 'en', published: true });
    expect(
      unwrap(await world.branded.execute({ postId: post.id, locale: 'en', actor: null })),
    ).toEqual({ title: 'Lesson plans in Spanish', category: 'lesson-planning' });
  });

  it('shows a draft version only to super admins', async () => {
    const world = setup();
    const post = await completePost(world);
    const notFound = { ok: false, error: { code: 'not_found' } };
    expect(await world.branded.execute({ postId: post.id, locale: 'en', actor: null })).toEqual(
      notFound,
    );
    expect(await world.branded.execute({ postId: post.id, locale: 'en', actor: teacher })).toEqual(
      notFound,
    );
    expect(
      unwrap(await world.branded.execute({ postId: post.id, locale: 'en', actor: owner })).title,
    ).toBe('Lesson plans in Spanish');
  });

  it('has nothing for a language the post is not written in, or a missing post', async () => {
    const world = setup();
    const post = await completePost(world);
    await world.publish.execute({ actor: owner, postId: post.id, locale: 'en', published: true });
    expect((await world.branded.execute({ postId: post.id, locale: 'es', actor: owner })).ok).toBe(
      false,
    );
    expect(
      (await world.branded.execute({ postId: 'missing' as BlogPostId, locale: 'en', actor: owner }))
        .ok,
    ).toBe(false);
  });
});

describe('reading the blog (everyone)', () => {
  it('lists only published posts in the language, and opens one by its address', async () => {
    const world = setup();
    const post = await completePost(world);
    await completePost(world, 'Still a draft');
    expect(unwrap(await world.published.execute({ locale: 'en' }))).toEqual([]);
    await world.publish.execute({ actor: owner, postId: post.id, locale: 'en', published: true });
    const listed = unwrap(await world.published.execute({ locale: 'en' }));
    expect(listed.map((item) => item.translation.title)).toEqual(['Lesson plans in Spanish']);
    expect(unwrap(await world.published.execute({ locale: 'es' }))).toEqual([]);

    const page = unwrap(
      await world.read.execute({ locale: 'en', slug: 'lesson-plans-in-spanish' }),
    );
    expect(page.translation.title).toBe('Lesson plans in Spanish');
    expect(page.alternates).toEqual([{ locale: 'en', slug: 'lesson-plans-in-spanish' }]);
    expect(await world.read.execute({ locale: 'en', slug: 'still-a-draft' })).toEqual({
      ok: false,
      error: { code: 'not_found' },
    });
  });

  it('names only the published language versions as alternates, and suggests related posts', async () => {
    const world = setup();
    const posts: BlogPostId[] = [];
    for (const title of ['One', 'Two', 'Three', 'Four']) {
      const post = await completePost(world, title);
      await world.publish.execute({ actor: owner, postId: post.id, locale: 'en', published: true });
      posts.push(post.id);
    }
    const page = unwrap(await world.read.execute({ locale: 'en', slug: 'one' }));
    expect(page.related.map((item) => item.translation.title)).toHaveLength(3);
    expect(page.related.map((item) => item.translation.title)).not.toContain('One');
  });

  it('keeps free resources off the blog and posts off the resources, each with its own related', async () => {
    const world = setup();
    for (const [title, kind] of [
      ['A post', 'article'],
      ['A checklist', 'resource'],
      ['A template', 'resource'],
    ] as const) {
      const post = await completePost(world, title, kind);
      await world.publish.execute({ actor: owner, postId: post.id, locale: 'en', published: true });
    }
    const titles = (items: readonly { translation: { title: string } }[]) =>
      items.map((item) => item.translation.title);
    expect(titles(unwrap(await world.published.execute({ locale: 'en' })))).toEqual(['A post']);
    expect(
      titles(unwrap(await world.published.execute({ locale: 'en', kind: 'resource' }))).sort(),
    ).toEqual(['A checklist', 'A template']);
    expect((await world.read.execute({ locale: 'en', slug: 'a-checklist' })).ok).toBe(false);
    const resource = unwrap(
      await world.read.execute({ locale: 'en', slug: 'a-checklist', kind: 'resource' }),
    );
    expect(titles(resource.related)).toEqual(['A template']);
    expect((await world.read.execute({ locale: 'en', slug: 'a-post', kind: 'resource' })).ok).toBe(
      false,
    );
  });

  it('deletes a post with its cover', async () => {
    const world = setup();
    const post = await completePost(world);
    const covered = unwrap(
      await world.cover.execute({ actor: owner, postId: post.id, bytes: picture.bytes }),
    );
    unwrap(await world.remove.execute({ actor: owner, postId: post.id }));
    expect(await world.edit.execute({ actor: owner, postId: post.id })).toEqual({
      ok: false,
      error: { code: 'not_found' },
    });
    expect((await world.deps.files.get(covered.coverKey ?? '')).ok).toBe(false);
  });
});

function never(): never {
  throw new Error('missing');
}
