
import axios from 'axios';
import iziToast from 'izitoast';
import 'izitoast/dist/css/iziToast.min.css';
import SimpleLightbox from 'simplelightbox';
import 'simplelightbox/dist/simple-lightbox.min.css';

const API_KEY = import.meta.env.VITE_PIXABAY_API_KEY;
const BASE_URL = 'https://pixabay.com/api/';
const PER_PAGE = 40;

const searchForm = document.querySelector('#search-form');
const gallery = document.querySelector('#gallery');
const loadMoreButton = document.querySelector('#load-more');
const loader = document.querySelector('#loader');
const endMessage = document.querySelector('#end-message');

let searchQuery = '';
let page = 1;
let totalHits = 0;

const lightbox = new SimpleLightbox('.gallery a', {
  captionsData: 'alt',
  captionDelay: 250,
});

searchForm.addEventListener('submit', handleSearch);
loadMoreButton.addEventListener('click', handleLoadMore);

async function handleSearch(event) {
  event.preventDefault();

  searchQuery = event.currentTarget.elements.searchQuery.value.trim();

  if (!searchQuery) {
    iziToast.warning({
      message: 'Please enter a search term!',
      position: 'topRight',
    });
    return;
  }

  if (!API_KEY) {
    iziToast.error({
      message: 'Pixabay API key is missing!',
      position: 'topRight',
    });
    return;
  }

  page = 1;
  totalHits = 0;

  gallery.innerHTML = '';
  endMessage.hidden = true;
  loadMoreButton.hidden = true;

  await fetchImages(false);
}

async function handleLoadMore() {
  if (page * PER_PAGE >= totalHits) {
    return;
  }

  page += 1;
  await fetchImages(true);
}

async function fetchImages(isLoadMore) {
  loader.hidden = false;
  loadMoreButton.disabled = true;

  try {
    const response = await axios.get(BASE_URL, {
      params: {
        key: API_KEY,
        q: searchQuery,
        image_type: 'photo',
        orientation: 'horizontal',
        safesearch: true,
        page,
        per_page: PER_PAGE,
      },
    });

    const { hits, totalHits: total } = response.data;
    totalHits = total;

    if (hits.length === 0 && page === 1) {
      iziToast.info({
        message:
          'Sorry, there are no images matching your search query. Please try again!',
        position: 'topRight',
      });
      return;
    }

    const markup = createGalleryMarkup(hits);
    gallery.insertAdjacentHTML('beforeend', markup);
    lightbox.refresh();

    if (isLoadMore) {
      scrollGallery();
    }

    const loadedImages = page * PER_PAGE;

    if (loadedImages >= totalHits) {
      loadMoreButton.hidden = true;

      if (totalHits > 0) {
        endMessage.hidden = false;
      }
    } else {
      loadMoreButton.hidden = false;
      endMessage.hidden = true;
    }
  } catch (error) {
    iziToast.error({
      message: 'Something went wrong. Please try again!',
      position: 'topRight',
    });
  } finally {
    loader.hidden = true;
    loadMoreButton.disabled = false;
  }
}

function createGalleryMarkup(images) {
  return images
    .map(
      image => `
        <li class="gallery-item">
          <a class="gallery-link" href="${image.largeImageURL}">
            <img
              class="gallery-image"
              src="${image.webformatURL}"
              alt="${image.tags}"
              loading="lazy"
            />
          </a>
          <div class="image-info">
            <div class="info-item">
              <strong>${image.likes}</strong>
              <span>Likes</span>
            </div>
            <div class="info-item">
              <strong>${image.views}</strong>
              <span>Views</span>
            </div>
            <div class="info-item">
              <strong>${image.comments}</strong>
              <span>Comments</span>
            </div>
            <div class="info-item">
              <strong>${image.downloads}</strong>
              <span>Downloads</span>
            </div>
          </div>
        </li>
      `
    )
    .join('');
}

function scrollGallery() {
  const firstCard = gallery.querySelector('.gallery-item');

  if (!firstCard) {
    return;
  }

  const cardHeight = firstCard.getBoundingClientRect().height;

  window.scrollBy({
    top: cardHeight * 2,
    behavior: 'smooth',
  });
}
