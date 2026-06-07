/*
 * BookBuddy Nexus front-end script
 *
 * This script manages client-side data for books and posts using
 * localStorage. It supports adding new books, searching books,
 * creating posts (reviews), and liking posts. Data persists across
 * browser sessions, providing a simple offline experience.
 */

// Default seed data for books and posts
const seedBooks = [
  {
    id: 1,
    title: '1984',
    author: 'George Orwell',
    genre: 'Dystopian',
    description: 'A dystopian novel about totalitarian surveillance.'
  },
  {
    id: 2,
    title: 'To Kill a Mockingbird',
    author: 'Harper Lee',
    genre: 'Classic',
    description: 'Explores themes of racial injustice and moral growth.'
  },
  {
    id: 3,
    title: 'Pride and Prejudice',
    author: 'Jane Austen',
    genre: 'Romance',
    description: 'A witty tale about manners, upbringing and marriage.'
  }
];

const seedPosts = [
  {
    id: 1,
    caption: 'Just finished reading 1984 — what a powerful story! Highly recommend.',
    bookId: 1,
    likes: 3,
    createdAt: new Date().toISOString()
  },
  {
    id: 2,
    caption: 'To Kill a Mockingbird opened my eyes to so many issues. A must-read!',
    bookId: 2,
    likes: 5,
    createdAt: new Date().toISOString()
  }
];

// Load data from localStorage or fall back to seed data
function loadData() {
  const books = JSON.parse(localStorage.getItem('bbn_books'));
  const posts = JSON.parse(localStorage.getItem('bbn_posts'));
  return {
    books: books && Array.isArray(books) && books.length ? books : seedBooks,
    posts: posts && Array.isArray(posts) && posts.length ? posts : seedPosts
  };
}

// Save books and posts to localStorage
function saveData(books, posts) {
  localStorage.setItem('bbn_books', JSON.stringify(books));
  localStorage.setItem('bbn_posts', JSON.stringify(posts));
}

// Render the list of books
function renderBooks(books) {
  const booksList = document.getElementById('books-list');
  booksList.innerHTML = '';
  books.forEach(book => {
    const li = document.createElement('li');
    li.className = 'book-item';
    li.innerHTML = `
      <h3>${book.title}</h3>
      <p><strong>Author:</strong> ${book.author}</p>
      ${book.genre ? `<p><strong>Genre:</strong> ${book.genre}</p>` : ''}
      ${book.description ? `<p>${book.description}</p>` : ''}
    `;
    booksList.appendChild(li);
  });
}

// Render options for tagging posts
function populateBookOptions(books) {
  const select = document.getElementById('post-book');
  select.innerHTML = '';
  books.forEach(book => {
    const option = document.createElement('option');
    option.value = book.id;
    option.textContent = `${book.title} by ${book.author}`;
    select.appendChild(option);
  });
}

// Render the list of posts sorted by likes (descending)
function renderPosts(posts, books) {
  // Sort posts by likes then by creation date
  const sortedPosts = [...posts].sort((a, b) => {
    if (b.likes === a.likes) {
      return new Date(b.createdAt) - new Date(a.createdAt);
    }
    return b.likes - a.likes;
  });
  const postsList = document.getElementById('posts-list');
  postsList.innerHTML = '';
  sortedPosts.forEach(post => {
    const book = books.find(b => b.id === post.bookId);
    const li = document.createElement('li');
    li.className = 'post-item';
    li.innerHTML = `
      <h4>${post.caption}</h4>
      <p>Tagged book: <em>${book ? book.title : 'Unknown Book'}</em></p>
      <button class="like-button" data-id="${post.id}">❤️ ${post.likes} Like${post.likes !== 1 ? 's' : ''}</button>
      <p class="timestamp">${new Date(post.createdAt).toLocaleString()}</p>
    `;
    postsList.appendChild(li);
  });
  // Attach like handlers
  document.querySelectorAll('.like-button').forEach(btn => {
    btn.addEventListener('click', () => {
      const postId = Number(btn.getAttribute('data-id'));
      likePost(postId);
    });
  });
}

// Add a new book from the form
function handleAddBook(e) {
  e.preventDefault();
  const title = document.getElementById('book-title').value.trim();
  const author = document.getElementById('book-author').value.trim();
  const genre = document.getElementById('book-genre').value.trim();
  const description = document.getElementById('book-description').value.trim();
  if (!title || !author) return;
  const data = loadData();
  const newBook = {
    id: Date.now(),
    title,
    author,
    genre,
    description
  };
  data.books.push(newBook);
  saveData(data.books, data.posts);
  renderBooks(data.books);
  populateBookOptions(data.books);
  // Clear form inputs
  document.getElementById('add-book-form').reset();
}

// Add a new post from the form
function handleAddPost(e) {
  e.preventDefault();
  const caption = document.getElementById('post-caption').value.trim();
  const bookId = Number(document.getElementById('post-book').value);
  if (!caption) return;
  const data = loadData();
  const newPost = {
    id: Date.now(),
    caption,
    bookId,
    likes: 0,
    createdAt: new Date().toISOString()
  };
  data.posts.push(newPost);
  saveData(data.books, data.posts);
  renderPosts(data.posts, data.books);
  // Clear form inputs
  document.getElementById('add-post-form').reset();
}

// Increase likes for a post
function likePost(postId) {
  const data = loadData();
  const post = data.posts.find(p => p.id === postId);
  if (post) {
    post.likes += 1;
    saveData(data.books, data.posts);
    renderPosts(data.posts, data.books);
  }
}

// Search books by title or author
function handleSearchBooks() {
  const query = document.getElementById('search-books').value.trim().toLowerCase();
  const data = loadData();
  const filtered = data.books.filter(book =>
    book.title.toLowerCase().includes(query) ||
    book.author.toLowerCase().includes(query)
  );
  renderBooks(filtered);
}

// Initialize the application
function init() {
  const data = loadData();
  renderBooks(data.books);
  populateBookOptions(data.books);
  renderPosts(data.posts, data.books);
  // Bind event listeners
  document.getElementById('add-book-form').addEventListener('submit', handleAddBook);
  document.getElementById('add-post-form').addEventListener('submit', handleAddPost);
  document.getElementById('search-books').addEventListener('input', handleSearchBooks);
}

// Run init when DOM is ready
document.addEventListener('DOMContentLoaded', init);