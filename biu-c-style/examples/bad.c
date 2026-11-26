#include <stdio.h>
#include <stdlib.h>
#include <stdbool.h>
#define maxSize 10
#define BASE 12
int globalCounter = 0;
enum day
{
    sunday,
    MONDAY
};
struct feature_node
{
    char *feature;
    struct feature_node *next_node;
};
int addNumbers(int a, int b);
int calc(int x);
bool valid(int number);
int sum_array(int array[10], int size);
int main()
{
    int my_var = 5;
    int Counter = 7;
    int array[maxSize];
    int bad[20];
    int *ptr = 0;
    bool done = false;
    static int calls = 0;
    int shemPrati = 3;
    int n = 4;
    char *text = malloc(40);
    int *numbers = malloc(maxSize * sizeof(int));
    if (ptr == 0)
    {
        return 0;
    }
    if (numbers != NULL)
    {
        my_var = 3; Counter = 2;
    }
    if (my_var == 97)
    {
        my_var = my_var + 55;
    }
    switch (my_var)
    {
        case 7:
            break;
    }
    for (int i = 0; i < 3; i++)
    {
        for (int j = 0; j < maxSize; j++)
        {
            if (i == j)
            {
                while (j > 0)
                {
                    j--;
                }
            }
        }
    }
    return 0;
}
int addNumbers(int a, int b)
{
    return a + b;
}
