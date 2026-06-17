// src/socket.js
import { io } from 'socket.io-client';
import { SOCKET_URL } from './config';

let socket;

export function getSocket() {
  if (!socket) {
    socket = io(SOCKET_URL, {
      transports: ['websocket'],
      // Header requis par ngrok pour bypasser la page d'avertissement
      extraHeaders: {
        'ngrok-skip-browser-warning': 'true',
      },
    });
  }
  return socket;
}

export function joinBoutiquier(boutiquierId) {
  getSocket().emit('join:boutiquier', boutiquierId);
}
