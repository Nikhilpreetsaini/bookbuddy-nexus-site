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

// Load books and posts from localStorage or fall back to seed data
function loadData() {
  const books = JSON.parse(localStorage.getItem('bbn_books'));
  const posts = JSON.parse(localStorage.getItem('bbn_posts'));
  return {
    books: books && Array.isArray(books) && books.length ? books : seedBooks,
    posts: posts && Array.isArray(posts) && posts.length ? posts : seedPosts
  };
}

// Seed logs (initially empty)
const seedLogs = [];

// Load reading logs from localStorage
function loadLogs() {
  const logs = JSON.parse(localStorage.getItem('bbn_logs'));
  return logs && Array.isArray(logs) ? logs : seedLogs;
}

// Save reading logs to localStorage
function saveLogs(logs) {
  localStorage.setItem('bbn_logs', JSON.stringify(logs));
}

// Compute current and longest reading streak for a given book
function computeStreak(bookId, logs) {
  const bookLogs = logs
    .filter(l => l.bookId === bookId)
    .sort((a, b) => new Date(a.date) - new Date(b.date));
  let currentStreak = 0;
  let longestStreak = 0;
  let prevDate = null;
  bookLogs.forEach(log => {
    const date = new Date(log.date);
    if (!prevDate) {
      currentStreak = 1;
    } else {
      const diff = (date - prevDate) / (1000 * 60 * 60 * 24);
      if (diff === 1) {
        currentStreak += 1;
      } else if (diff > 1) {
        currentStreak = 1;
      }
    }
    if (currentStreak > longestStreak) longestStreak = currentStreak;
    prevDate = date;
  });
  return { currentStreak, longestStreak };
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
  const logs = loadLogs();
  books.forEach(book => {
    const { currentStreak, longestStreak } = computeStreak(book.id, logs);
    const li = document.createElement('li');
    li.className = 'book-item';
    li.innerHTML = `
      <h3>${book.title}</h3>
      <p><strong>Author:</strong> ${book.author}</p>
      ${book.genre ? `<p><strong>Genre:</strong> ${book.genre}</p>` : ''}
      ${book.description ? `<p>${book.description}</p>` : ''}
      <p class="streak-info">Current streak: ${currentStreak} day${currentStreak !== 1 ? 's' : ''} | Longest: ${longestStreak} day${longestStreak !== 1 ? 's' : ''}</p>
      <button class="log-session-button" data-id="${book.id}">Log Reading Session</button>
      <button class="delete-book-button" data-id="${book.id}">Delete</button>
    `;
    booksList.appendChild(li);
  });
  // Attach event handlers after rendering
  document.querySelectorAll('.delete-book-button').forEach(btn => {
    btn.addEventListener('click', () => {
      const bookId = Number(btn.getAttribute('data-id'));
      deleteBook(bookId);
    });
  });
  document.querySelectorAll('.log-session-button').forEach(btn => {
    btn.addEventListener('click', () => {
      const bookId = Number(btn.getAttribute('data-id'));
      logReadingSession(bookId);
    });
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
  // Re-render everything to update stats and reading logs
  renderAll();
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
  // Re-render everything to update stats
  renderAll();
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
    // Re-render to update stats and post ordering
    renderAll();
  }
}

// Delete a book and associated posts/logs
function deleteBook(bookId) {
  const data = loadData();
  const logs = loadLogs();
  const bookIndex = data.books.findIndex(b => b.id === bookId);
  if (bookIndex > -1) {
    data.books.splice(bookIndex, 1);
    // Remove posts referencing this book
    data.posts = data.posts.filter(p => p.bookId !== bookId);
    // Remove logs referencing this book
    const filteredLogs = logs.filter(l => l.bookId !== bookId);
    saveData(data.books, data.posts);
    saveLogs(filteredLogs);
    renderAll();
  }
}

// Log a reading session for a book (today's date)
function logReadingSession(bookId) {
  const logs = loadLogs();
  const today = new Date().toISOString().substring(0, 10);
  logs.push({ bookId: bookId, date: today });
  saveLogs(logs);
  renderAll();
}

// Render statistics about books and posts
function renderStats(books, posts) {
  const totalBooksElem = document.getElementById('stats-total-books');
  const totalPostsElem = document.getElementById('stats-total-posts');
  const topPostElem = document.getElementById('stats-top-post');
  totalBooksElem.textContent = `Total books: ${books.length}`;
  totalPostsElem.textContent = `Total posts: ${posts.length}`;
  if (posts.length > 0) {
    // Find post with most likes
    const top = [...posts].sort((a, b) => {
      if (b.likes === a.likes) {
        return new Date(b.createdAt) - new Date(a.createdAt);
      }
      return b.likes - a.likes;
    })[0];
    const snippet = top.caption.length > 50 ? top.caption.substring(0, 47) + '…' : top.caption;
    topPostElem.textContent = `Top post: "${snippet}" (❤️ ${top.likes})`;
  } else {
    topPostElem.textContent = 'Top post: N/A';
  }
}

// Render reading log summary for each book
function renderReadingLog(books, logs) {
  const container = document.getElementById('reading-log');
  container.innerHTML = '';
  books.forEach(book => {
    const { currentStreak, longestStreak } = computeStreak(book.id, logs);
    const logCount = logs.filter(l => l.bookId === book.id).length;
    const div = document.createElement('div');
    div.className = 'reading-log-item';
    div.innerHTML = `
      <h4>${book.title}</h4>
      <p>Total sessions: ${logCount}</p>
      <p>Current streak: ${currentStreak} day${currentStreak !== 1 ? 's' : ''}</p>
      <p>Longest streak: ${longestStreak} day${longestStreak !== 1 ? 's' : ''}</p>
    `;
    container.appendChild(div);
  });
}

// Render everything: books, posts, stats, reading log
function renderAll() {
  const data = loadData();
  const logs = loadLogs();
  renderBooks(data.books);
  populateBookOptions(data.books);
  renderPosts(data.posts, data.books);
  renderStats(data.books, data.posts);
  renderReadingLog(data.books, logs);
}

// Search books by title or author
function handleSearchBooks() {
  const query = document.getElementById('search-books').value.trim().toLowerCase();
  const data = loadData();
  const filtered = data.books.filter(book =>
    book.title.toLowerCase().includes(query) ||
    book.author.toLowerCase().includes(query) ||
    (book.genre && book.genre.toLowerCase().includes(query))
  );
  renderBooks(filtered);
}

// Initialize the application
function init() {
  // Render all components
  renderAll();
  // Bind event listeners
  document.getElementById('add-book-form').addEventListener('submit', handleAddBook);
  document.getElementById('add-post-form').addEventListener('submit', handleAddPost);
  document.getElementById('search-books').addEventListener('input', handleSearchBooks);
}

// Run init when DOM is ready
document.addEventListener('DOMContentLoaded', init);