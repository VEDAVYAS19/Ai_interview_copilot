from dotenv import load_dotenv
import os
from pinecone import Pinecone

load_dotenv()
api_key = os.getenv('PINECONE_API_KEY')
if not api_key:
    print('No PINECONE_API_KEY found in environment')
    raise SystemExit(1)

pc = Pinecone(api_key=api_key)
index_name = 'ai-copilot-index'
print('Existing indexes before ->', list(pc.list_indexes()))
if index_name in list(pc.list_indexes()):
    print('Index already exists:', index_name)
else:
    print('Creating index:', index_name)
    # Prefer creating a serverless index (widely available)
    from pinecone import ServerlessSpec

    # Try several serverless regions that may be allowed on free plan
    serverless_regions = [
        ("aws", "us-east-1"),
        ("aws", "us-west-2"),
        ("gcp", "us-central1"),
        ("gcp", "europe-west1"),
        ("aws", "us-east-2"),
    ]

    created = False
    for cloud, region in serverless_regions:
        try:
            spec = ServerlessSpec(cloud=cloud, region=region)
            print('Attempting ServerlessSpec:', cloud, region)
            pc.create_index(name=index_name, dimension=384, metric='cosine', spec=spec)
            print('Created with ServerlessSpec', cloud, region)
            created = True
            break
        except Exception as e:
            print('Serverless create failed for', cloud, region, '->', e)

    if not created:
        # Try PodSpec fallback (may require paid quota)
        from pinecone import PodSpec
        try:
            spec2 = PodSpec(environment="us-east1-gcp", pod_type="p1.x1")
            print('Attempting create with PodSpec:', spec2)
            pc.create_index(name=index_name, dimension=384, metric='cosine', spec=spec2)
            print('Index created with PodSpec')
            created = True
        except Exception as e2:
            print('PodSpec create failed ->', e2)

    if not created:
        raise RuntimeError('Failed to create index with tried specs/regions; please create an index in the Pinecone console or upgrade project quotas')

print('Existing indexes after ->', list(pc.list_indexes()))
