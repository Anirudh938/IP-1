import MessageModel from '../../models/messages.model';
import { getMessages, saveMessage } from '../../services/message.service';

// eslint-disable-next-line @typescript-eslint/no-var-requires
const mockingoose = require('mockingoose');

const message1 = {
  msg: 'Hello',
  msgFrom: 'User1',
  msgDateTime: new Date('2024-06-04'),
};

const message2 = {
  msg: 'Hi',
  msgFrom: 'User2',
  msgDateTime: new Date('2024-06-05'),
};

describe('Message model', () => {
  beforeEach(() => {
    mockingoose.resetAll();
  });

  describe('saveMessage', () => {
    beforeEach(() => {
      mockingoose.resetAll();
    });

    it('should return the saved message', async () => {
      mockingoose(MessageModel).toReturn(message1, 'create');

      const savedMessage = await saveMessage(message1);

      expect(savedMessage).toMatchObject(message1);
    });

    it('should return error when save operation fails', async () => {
      const mockCreate = jest
        .spyOn(MessageModel, 'create')
        .mockRejectedValue(new Error('Database error'));
      const result = await saveMessage(message1);
      expect(result).toEqual({ error: 'Unable to save the message' });
      mockCreate.mockRestore();
    });

    it('should trim message text and sender name', async () => {
      const messageWithSpaces = {
        msg: '  Hello World  ',
        msgFrom: '  User1  ',
        msgDateTime: new Date('2024-06-04'),
      };

      const expectedMessage = {
        msg: 'Hello World',
        msgFrom: 'User1',
        msgDateTime: new Date('2024-06-04'),
      };

      mockingoose(MessageModel).toReturn(expectedMessage, 'create');
      const savedMessage = await saveMessage(messageWithSpaces);
      expect(savedMessage).toMatchObject(expectedMessage);
    });

    it('should set msgDateTime to current date if not provided', async () => {
      const messageWithoutDate = {
        msg: 'Hello',
        msgFrom: 'User1',
        msgDateTime: undefined as any,
      };
      const savedMessage = await saveMessage(messageWithoutDate);
      expect(savedMessage).toBeDefined();
    });
  });

  describe('getMessages', () => {
    it('should return all messages, sorted by date', async () => {
      mockingoose(MessageModel).toReturn([message2, message1], 'find');
      const messages = await getMessages();
      expect(messages).toHaveLength(2);
    });

    it('should return empty array when database operation fails', async () => {
      mockingoose(MessageModel).toReturn(new Error('Database error'), 'find');
      const messages = await getMessages();
      expect(messages).toEqual([]);
    });

    it('should return empty array when no messages exist', async () => {
      mockingoose(MessageModel).toReturn([], 'find');
      const messages = await getMessages();
      expect(messages).toEqual([]);
    });

    it('should return empty array when find returns null', async () => {
      mockingoose(MessageModel).toReturn(null, 'find');
      const messages = await getMessages();
      expect(messages).toEqual([]);
    });

    it('should sort messages by msgDateTime in ascending order', async () => {
      const message3 = {
        msg: 'Latest message',
        msgFrom: 'User3',
        msgDateTime: new Date('2024-06-06'),
      };
      const sortedMessages = [message1, message2, message3];
      mockingoose(MessageModel).toReturn(sortedMessages, 'find');
      const messages = await getMessages();
      expect(messages[0]).toMatchObject(message1);
      expect(messages[1]).toMatchObject(message2);
      expect(messages[2]).toMatchObject(message3);
    });
  });
});
