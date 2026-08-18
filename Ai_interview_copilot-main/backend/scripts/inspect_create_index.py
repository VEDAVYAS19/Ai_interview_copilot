from dotenv import load_dotenv
import os
load_dotenv()
from pinecone import Pinecone
pc = Pinecone(api_key=os.getenv('PINECONE_API_KEY'))
import inspect
sig = inspect.signature(pc.create_index)
print('signature:', sig)
print('doc:', pc.create_index.__doc__)
# Try to find ServerlessSpec and PodSpec types
import pinecone
print('pinecone module attrs:', [a for a in dir(pinecone) if 'Spec' in a or 'spec' in a.lower()][:40])
# Print available classes
for name in ['ServerlessSpec','PodSpec','IndexSpec','VectorIndexSpec']:
    if hasattr(pinecone, name):
        print('Found', name, getattr(pinecone, name))
    else:
        print('No', name)
