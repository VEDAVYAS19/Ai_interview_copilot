from dotenv import load_dotenv
import os
load_dotenv()
from pinecone import Pinecone
pc = Pinecone(api_key=os.getenv('PINECONE_API_KEY'))
import inspect
print('create_index signature:', inspect.signature(pc.create_index))
print(pc.create_index.__doc__)
