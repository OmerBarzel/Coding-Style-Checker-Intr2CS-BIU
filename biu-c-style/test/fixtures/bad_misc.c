#include <stdio.h> //>> 5.0.2
#include <stdlib.h>
#include <stdbool.h>
#define maxSize 10 //>> 2.0.5
#define BASE 12
int globalCounter = 0; //>> 3.0.1
enum day //>> 2.0.6
{
    sunday, //>> 2.0.6
    MONDAY
};
struct feature_node //>> 2.0.7
{
    char *feature;
    struct feature_node *next_node; //>> 2.0.2
};
int addNumbers(int a, int b);
int calc(int x);
bool valid(int number);
int sum_array(int array[10], int size);
int main()
{
    int my_var = 5; //>> 2.0.2
    int Counter = 7; //>> 2.0.2
    int array[maxSize]; //>> 3.0.6
    int bad[20]; //>> 3.0.6
    int *ptr = 0; //>> 3.0.4
    bool done = false; //>> 2.0.4
    static int calls = 0; //>> 3.0.1
    int shemPrati = 3; //>> 2.0.1
    int n = 4; //>> 2.0.2
    char *text = malloc(40); //>> 3.0.2
    int *numbers = malloc(maxSize * sizeof(int));
    if (ptr == 0) //>> 3.0.4
    {
        return 0;
    }
    if (numbers != NULL)
    {
        my_var = 3; Counter = 2; //>> 6.0.1
    }
    if (my_var == 97) //>> 3.0.5
    {
        my_var = my_var + 55; //>> 3.0.5
    }
    switch (my_var) //>> 4.0.2
    {
        case 7:
            break;
    }
    for (int i = 0; i < 3; i++) //>> 3.0.5
    {
        for (int j = 0; j < maxSize; j++)
        {
            if (i == j)
            {
                while (j > 0) //>> 4.0.1
                {
                    j--;
                }
            }
        }
    }
    return 0;
}
int addNumbers(int a, int b) //>> 5.0.3 2.0.2
{
    return a + b;
}
