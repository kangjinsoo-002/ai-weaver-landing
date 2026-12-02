const servicePreviewUrl = './index.html?preview=weaver-entry';
const businessSelector = '[aria-label="BUSINESS페이지 더보기"]';
const serviceSelector = 'a[href="https://www.maymust.com/mustaiservice"]';
const wait = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));

function restoreMagazinePosts() {
  const gallery = document.querySelector('#comp-m8s2ndvy [data-hook="post-list-root"]');
  if (!gallery) return;

  const posts = document.createElement('div');
  posts.className = 'weaver-tour-posts';
  for (const item of gallery.querySelectorAll('[data-hook="item-container"]')) {
    const title = item.querySelector('[data-hook="post-title"]');
    const link = title?.closest('a[href]');
    const thumbnail = item.querySelector('img[src]');
    if (!link || !thumbnail) continue;

    const card = document.createElement('a');
    card.href = link.href;
    const picture = thumbnail.closest('picture');
    const image = (picture || thumbnail).cloneNode(true);
    const img = picture ? image.querySelector('img') : image;
    img.alt = '';
    img.removeAttribute('id');
    image.removeAttribute('id');
    const heading = document.createElement('h2');
    heading.textContent = title.textContent.trim();
    const description = document.createElement('p');
    description.textContent = item.querySelector('[data-hook="post-description"]')?.textContent.trim() || '';
    card.append(image, heading, description);
    posts.append(card);
  }

  if (posts.childElementCount) gallery.after(posts);
}

async function showMenuRoute() {
  window.scrollTo({ top: 0, behavior: 'instant' });
  await wait(420);
  let business = [...document.querySelectorAll(businessSelector)].find(button => button.getClientRects().length);
  if (!business) {
    const mobileMenu = document.querySelector('.wixui-hamburger-open-button');
    mobileMenu?.click();
    await wait(500);
    business = [...document.querySelectorAll('[aria-label="AI Full Stack페이지 더보기"]')]
      .find(button => button.getClientRects().length);
    business?.click();
  }
  const menuItem = business?.closest('li');
  const service = menuItem?.querySelector(serviceSelector);

  if (!service) {
    location.replace(servicePreviewUrl);
    return;
  }

  if (business.matches(businessSelector)) menuItem.classList.add('weaver-tour-menu-open');
  service.href = servicePreviewUrl;
  service.addEventListener('click', event => {
    event.preventDefault();
    event.stopImmediatePropagation();
    location.assign(servicePreviewUrl);
  }, { capture: true });
  business.setAttribute('aria-expanded', 'true');
  await wait(680);

  service.classList.add('weaver-tour-service');
  service.focus({ preventScroll: true });
  await wait(1000);
  service.click();
}

restoreMagazinePosts();
showMenuRoute();
