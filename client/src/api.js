import axios from 'axios';

const API = axios.create({
  // baseURL: 'http://localhost:5000/api', // 👈 your backend base URL
   baseURL: 'http://192.168.0.201:5000/api',
});

export default API;