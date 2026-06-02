import { Injectable, Logger } from '@nestjs/common';
import * as crypto from 'crypto';

@Injectable()
export class EncryptionService {
  private readonly logger = new Logger(EncryptionService.name);
  
  // 32-byte key for AES-256
  private readonly algorithm = 'aes-256-gcm';
  private get masterKey(): Buffer {
    const key = process.env.MASTER_ENCRYPTION_KEY;
    if (!key) {
      // Fallback for development, DO NOT use in production
      return crypto.scryptSync('fallback-secret-password-do-not-use', 'salt', 32);
    }
    return Buffer.from(key, 'hex'); // Assuming the key is provided as a hex string
  }

  encrypt(text: string): string {
    if (!text) return text;
    
    try {
      // 96-bit IV is standard for GCM
      const iv = crypto.randomBytes(12);
      const cipher = crypto.createCipheriv(this.algorithm, this.masterKey, iv);
      
      let encrypted = cipher.update(text, 'utf8', 'hex');
      encrypted += cipher.final('hex');
      
      const authTag = cipher.getAuthTag().toString('hex');
      
      // Format: iv:authTag:encryptedText
      return `${iv.toString('hex')}:${authTag}:${encrypted}`;
    } catch (e) {
      this.logger.error('Encryption failed', e);
      throw new Error('Encryption failed');
    }
  }

  decrypt(encryptedData: string): string {
    if (!encryptedData) return encryptedData;
    
    try {
      const parts = encryptedData.split(':');
      if (parts.length !== 3) {
        throw new Error('Invalid encrypted data format');
      }
      
      const iv = Buffer.from(parts[0], 'hex');
      const authTag = Buffer.from(parts[1], 'hex');
      const encryptedText = parts[2];
      
      const decipher = crypto.createDecipheriv(this.algorithm, this.masterKey, iv);
      decipher.setAuthTag(authTag);
      
      let decrypted = decipher.update(encryptedText, 'hex', 'utf8');
      decrypted += decipher.final('utf8');
      
      return decrypted;
    } catch (e) {
      this.logger.error('Decryption failed', e);
      throw new Error('Decryption failed');
    }
  }
}
